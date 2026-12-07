import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Phase 3D: public enquiry endpoint, admin enquiry management and dashboard
 * statistics. Runs against a throwaway in-memory MongoDB; nothing is sent to
 * customers (the API never sends email / SMS / WhatsApp messages).
 */
let mongo;
let app;
let db;
let Enquiry;
let cookie;
let enquiryLimiterStore;

before(async () => {
  ({ mongo } = await startTestEnv());
  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { Admin } = await import('../src/models/Admin.js');
  ({ Enquiry } = await import('../src/models/Enquiry.js'));
  ({ enquiryLimiterStore } = await import('../src/middleware/rateLimiters.js'));
  const { hashPassword } = await import('../src/services/passwordService.js');

  await db.connectDB(process.env.MONGODB_URI);
  await Promise.all([Admin.init(), Enquiry.init()]);
  await Admin.create({ email: TEST_ADMIN.email, passwordHash: await hashPassword(TEST_ADMIN.password) });
  app = createApp();

  const login = await request(app).post('/api/auth/login').send(TEST_ADMIN).expect(200);
  cookie = login.headers['set-cookie'].find((c) => c.startsWith('mi_admin_token=')).split(';')[0];
});

after(async () => {
  await db?.disconnectDB();
  await mongo?.stop();
});

beforeEach(async () => {
  await Enquiry.deleteMany({});
  await enquiryLimiterStore.resetAll();
});

/* ---------- helpers ---------- */
const THANK_YOU =
  'Thank you for contacting Modern Interia! Your enquiry has been received. Our team will get in touch with you soon.';

let seq = 0;
const valid = (overrides = {}) => ({
  customerName: 'Asha Mehta',
  phone: '98765 43210',
  email: 'asha@example.com',
  service: 'modular-kitchens',
  location: 'Andheri West, Mumbai',
  message: 'We need a modular kitchen for a 2BHK flat, about 10 x 8 ft.',
  ...overrides,
});

const submit = (body, origin = TEST_CLIENT_URL) => {
  const req = request(app).post('/api/enquiries');
  if (origin) req.set('Origin', origin);
  return req.send(body);
};

const adminApi = {
  get: (path) => request(app).get(`/api/admin/enquiries${path}`).set('Cookie', cookie),
  patch: (path, body) => request(app).patch(`/api/admin/enquiries${path}`).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL).send(body),
  delete: (path) => request(app).delete(`/api/admin/enquiries${path}`).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
};

/** Inserts enquiries directly (bypassing the public rate limit), with optional createdAt. */
async function seed(overrides = {}) {
  seq += 1;
  return Enquiry.create({
    customerName: `Customer ${seq}`,
    phone: `+9198765${String(10000 + seq).slice(-5)}`,
    email: `customer${seq}@example.com`,
    service: 'home-interiors',
    location: 'Mumbai',
    message: 'Looking for complete home interiors.',
    ...overrides,
  });
}

/* ===================================================================== */
describe('POST /api/enquiries (public)', () => {
  it('saves a valid enquiry and only then returns the confirmation message', async () => {
    const res = await submit(valid()).expect(201);
    assert.deepEqual(res.body, { success: true, message: THANK_YOU });

    const saved = await Enquiry.find().lean();
    assert.equal(saved.length, 1);
    const [e] = saved;
    assert.equal(e.customerName, 'Asha Mehta');
    assert.equal(e.phone, '+919876543210', 'phone is normalised');
    assert.equal(e.email, 'asha@example.com');
    assert.equal(e.service, 'modular-kitchens');
    assert.equal(e.location, 'Andheri West, Mumbai');
    assert.equal(e.status, 'new');
    assert.equal(e.source, 'website');
    assert.equal(e.adminNotes, '');
    assert.equal(e.contactedAt, null);
    assert.ok(e.createdAt instanceof Date);
  });

  it('accepts a submission without an email address', async () => {
    await submit(valid({ email: undefined })).expect(201);
    await submit(valid({ email: '', phone: '+91 91234 56789' })).expect(201);
    const emails = (await Enquiry.find().lean()).map((e) => e.email);
    assert.deepEqual(emails, ['', '']);
  });

  it('does not return the stored record, its id or its status', async () => {
    const res = await submit(valid()).expect(201);
    const raw = JSON.stringify(res.body);
    for (const leak of ['_id', '"id"', 'status', 'adminNotes', '+919876543210']) assert.ok(!raw.includes(leak), leak);
  });

  it('rejects missing required fields with a message per field', async () => {
    const res = await submit({}).expect(400);
    assert.equal(res.body.success, false);
    for (const field of ['customerName', 'phone', 'service', 'location', 'message']) {
      assert.ok(res.body.details[field], `expected an error for ${field}`);
    }
    assert.equal(res.body.details.email, undefined, 'email is optional');
    assert.equal(await Enquiry.countDocuments(), 0);
  });

  it('rejects blank and whitespace-only required fields', async () => {
    const res = await submit(valid({ customerName: '   ', location: '  ', message: '    ' })).expect(400);
    assert.ok(res.body.details.customerName);
    assert.ok(res.body.details.location);
    assert.ok(res.body.details.message);
  });

  it('rejects an invalid email address', async () => {
    for (const email of ['not-an-email', 'a@b', 'two@@example.com', 'spaces in@example.com']) {
      const res = await submit(valid({ email })).expect(400);
      assert.equal(res.body.details.email, 'Enter a valid email address.', email);
    }
    assert.equal(await Enquiry.countDocuments(), 0);
  });

  it('stores email addresses in lower case', async () => {
    await submit(valid({ email: 'Asha.Mehta@Example.COM' })).expect(201);
    assert.equal((await Enquiry.findOne().lean()).email, 'asha.mehta@example.com');
  });

  it('rejects invalid phone numbers', async () => {
    for (const phone of ['12345', '5876543210', '98765 4321', 'call me', '+1 23', '9876543210123456789012', '+0123456789']) {
      const res = await submit(valid({ phone })).expect(400);
      assert.match(res.body.details.phone, /valid 10-digit mobile number/, phone);
    }
    assert.equal(await Enquiry.countDocuments(), 0);
  });

  it('normalises the usual ways of writing a phone number', async () => {
    const cases = [
      ['9876543210', '+919876543210'],
      ['+91 98765-43211', '+919876543211'],
      ['91 98765 43212', '+919876543212'],
      ['098765 43213', '+919876543213'],
      ['(+91) 98765.43214', '+919876543214'],
      ['+44 20 7946 0958', '+442079460958'],
    ];
    for (const [input, stored] of cases) {
      await enquiryLimiterStore.resetAll();
      await submit(valid({ phone: input, message: `Enquiry from ${input} about a kitchen.` })).expect(201);
      assert.ok(await Enquiry.exists({ phone: stored }), `${input} -> ${stored}`);
    }
  });

  it('rejects a service that is not offered', async () => {
    for (const service of ['plumbing', 'Home Interiors', '', 'other ']) {
      const res = await submit(valid({ service })).expect(400);
      assert.equal(res.body.details.service, 'Choose a service from the list.', JSON.stringify(service));
    }
  });

  it('accepts every service shown on the website, plus "other"', async () => {
    const { ENQUIRY_SERVICE_VALUES } = await import('../src/constants/enquiry.js');
    for (const service of ENQUIRY_SERVICE_VALUES) {
      await enquiryLimiterStore.resetAll();
      await submit(valid({ service, message: `Please quote for ${service} work.` })).expect(201);
    }
    assert.equal(await Enquiry.countDocuments(), ENQUIRY_SERVICE_VALUES.length);
  });

  it('rejects input that is too long', async () => {
    const res = await submit(
      valid({ customerName: 'A'.repeat(81), location: 'L'.repeat(121), message: 'M'.repeat(2001), email: `${'e'.repeat(250)}@x.com` }),
    ).expect(400);
    assert.match(res.body.details.customerName, /at most 80/);
    assert.match(res.body.details.location, /at most 120/);
    assert.match(res.body.details.message, /at most 2000/);
    assert.ok(res.body.details.email);
  });

  it('accepts input exactly at the limits', async () => {
    await submit(valid({ customerName: 'A'.repeat(80), location: 'L'.repeat(120), message: 'M'.repeat(2000) })).expect(201);
  });

  it('rejects a too-short name or message', async () => {
    const res = await submit(valid({ customerName: 'A', message: 'Hi there' })).expect(400);
    assert.match(res.body.details.customerName, /at least 2/);
    assert.match(res.body.details.message, /at least 10/);
  });

  it('rejects request bodies over the size limit (413)', async () => {
    const res = await submit(valid({ message: 'x'.repeat(12_000) })).expect(413);
    assert.equal(res.body.message, 'Request body is too large.');
  });

  it('rejects unknown fields, so visitors cannot set status, notes or other internal fields', async () => {
    for (const extra of [{ status: 'converted' }, { adminNotes: 'VIP' }, { source: 'admin' }, { contactedAt: '2026-01-01' }, { _id: 'x' }, { isAdmin: true }]) {
      const res = await submit(valid(extra)).expect(400);
      assert.ok(res.body.details._root, JSON.stringify(extra));
    }
    assert.equal(await Enquiry.countDocuments(), 0);
  });

  it('rejects non-string values instead of coercing them', async () => {
    const res = await submit(valid({ customerName: { $gt: '' }, phone: 9876543210, location: ['Mumbai'] })).expect(400);
    assert.ok(res.body.details.customerName);
    assert.ok(res.body.details.phone);
    assert.ok(res.body.details.location);
  });

  it('strips HTML and control characters and tidies whitespace', async () => {
    await submit(
      valid({
        customerName: '  <b>Asha</b>   Mehta\u0007 ',
        location: '<script>alert(1)</script>Bandra',
        message: 'Line one <img src=x onerror=alert(1)>\r\n\r\n\r\n\r\nLine two   ',
      }),
    ).expect(201);
    const e = await Enquiry.findOne().lean();
    assert.equal(e.customerName, 'Asha Mehta');
    assert.equal(e.location, 'alert(1)Bandra');
    assert.equal(e.message, 'Line one\n\nLine two');
  });

  it('honeypot: a filled hidden field gets the normal response but nothing is saved', async () => {
    const res = await submit(valid({ website: 'https://spam.example' })).expect(201);
    assert.deepEqual(res.body, { success: true, message: THANK_YOU });
    assert.equal(await Enquiry.countDocuments(), 0);
  });

  it('an empty honeypot field is treated as a real visitor', async () => {
    await submit(valid({ website: '' })).expect(201);
    assert.equal(await Enquiry.countDocuments(), 1);
  });

  it('rejects messages stuffed with links', async () => {
    const message = 'Cheap deals https://a.example https://b.example www.c.example';
    const res = await submit(valid({ message })).expect(400);
    assert.match(res.body.details.message, /links/);
    await submit(valid({ message: 'See my current kitchen photos: https://photos.example/album' })).expect(201);
  });

  it('does not save the same enquiry twice when it is resubmitted', async () => {
    await submit(valid()).expect(201);
    const again = await submit(valid({ phone: '+91 98765 43210', customerName: 'Asha M' })).expect(200);
    assert.deepEqual(again.body, { success: true, message: THANK_YOU });
    assert.equal(await Enquiry.countDocuments(), 1);

    // Different message or service from the same person is a new enquiry.
    await submit(valid({ message: 'Also need false ceilings for the living room.' })).expect(201);
    await submit(valid({ service: 'false-ceilings' })).expect(201);
    assert.equal(await Enquiry.countDocuments(), 3);
  });

  it('saves an identical enquiry again once the duplicate window has passed', async () => {
    await submit(valid()).expect(201);
    // createdAt is immutable in Mongoose, so backdate it through the raw collection.
    await Enquiry.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 11 * 60 * 1000) } });
    await submit(valid()).expect(201);
    assert.equal(await Enquiry.countDocuments(), 2);
  });

  it('rate limits accepted submissions per IP (429 after 5 per hour)', async () => {
    for (let i = 0; i < 5; i += 1) {
      await submit(valid({ message: `Enquiry number ${i} about kitchens.` })).expect(201);
    }
    const res = await submit(valid({ message: 'Enquiry number 6 about kitchens.' })).expect(429);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /try again later/);
    assert.equal(await Enquiry.countDocuments(), 5);
  });

  it('validation failures do not use up the rate limit', async () => {
    for (let i = 0; i < 8; i += 1) await submit(valid({ phone: 'bad' })).expect(400);
    await submit(valid()).expect(201);
  });

  it('a database failure returns a safe 503 and never claims success', async () => {
    const original = Enquiry.create;
    Enquiry.create = async () => {
      throw new Error('MongoServerError: connection to mongodb://user:secret@cluster refused');
    };
    try {
      const res = await submit(valid()).expect(503);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /could not save your enquiry/);
      const raw = JSON.stringify(res.body);
      for (const leak of ['stack', 'Mongo', 'mongodb://', 'secret', 'Thank you']) assert.ok(!raw.includes(leak), leak);
    } finally {
      Enquiry.create = original;
    }
    assert.equal(await Enquiry.countDocuments(), 0);
    // The failed attempt did not use up the rate limit and the endpoint recovers.
    await submit(valid()).expect(201);
  });

  it('rejects submissions from other websites (Origin check)', async () => {
    const res = await submit(valid(), 'https://evil.example').expect(403);
    assert.equal(res.body.success, false);
    assert.equal(await Enquiry.countDocuments(), 0);
  });

  it('rejects malformed JSON safely', async () => {
    const res = await request(app)
      .post('/api/enquiries')
      .set('Origin', TEST_CLIENT_URL)
      .set('Content-Type', 'application/json')
      .send('{"customerName": ')
      .expect(400);
    assert.equal(res.body.message, 'Malformed JSON in request body.');
  });
});

describe('public API cannot read enquiries', () => {
  it('has no public list, detail, update or delete endpoint', async () => {
    const e = await seed();
    await request(app).get('/api/enquiries').expect(404);
    await request(app).get(`/api/enquiries/${e.id}`).expect(404);
    await request(app).patch(`/api/enquiries/${e.id}`).set('Origin', TEST_CLIENT_URL).send({ status: 'closed' }).expect(404);
    await request(app).delete(`/api/enquiries/${e.id}`).set('Origin', TEST_CLIENT_URL).expect(404);
    assert.equal((await Enquiry.findById(e.id)).status, 'new');
  });

  it('every admin enquiry endpoint requires login', async () => {
    const e = await seed();
    const anon = [
      request(app).get('/api/admin/enquiries'),
      request(app).get(`/api/admin/enquiries/${e.id}`),
      request(app).patch(`/api/admin/enquiries/${e.id}/status`).send({ status: 'closed' }),
      request(app).patch(`/api/admin/enquiries/${e.id}/notes`).send({ adminNotes: 'x', version: 0 }),
      request(app).delete(`/api/admin/enquiries/${e.id}`),
    ];
    for (const req of anon) {
      const res = await req.expect(401);
      assert.ok(!JSON.stringify(res.body).includes(e.customerName));
    }
    await request(app).get('/api/admin/enquiries').set('Cookie', 'mi_admin_token=forged.token.value').expect(401);
    const after = await Enquiry.findById(e.id).lean();
    assert.equal(after.status, 'new');
    assert.equal(after.adminNotes, '');
  });

  it('a logged-out session can no longer read enquiries', async () => {
    const login = await request(app).post('/api/auth/login').send(TEST_ADMIN).expect(200);
    const temp = login.headers['set-cookie'].find((c) => c.startsWith('mi_admin_token=')).split(';')[0];
    await request(app).get('/api/admin/enquiries').set('Cookie', temp).expect(200);
    await request(app).post('/api/auth/logout').set('Cookie', temp).set('Origin', TEST_CLIENT_URL).expect(200);
    await request(app).get('/api/admin/enquiries').set('Cookie', temp).expect(401);
    // Logout revokes every session, so log the shared test session back in.
    const relogin = await request(app).post('/api/auth/login').send(TEST_ADMIN).expect(200);
    cookie = relogin.headers['set-cookie'].find((c) => c.startsWith('mi_admin_token=')).split(';')[0];
  });

  it('blocks cross-site changes to admin enquiry routes', async () => {
    const e = await seed();
    await request(app)
      .patch(`/api/admin/enquiries/${e.id}/status`)
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example')
      .send({ status: 'closed' })
      .expect(403);
    await request(app).delete(`/api/admin/enquiries/${e.id}`).set('Cookie', cookie).set('Origin', 'https://evil.example').expect(403);
    assert.ok(await Enquiry.exists({ _id: e.id }));
  });
});

/* ===================================================================== */
describe('GET /api/admin/enquiries', () => {
  it('lists newest first with pagination metadata', async () => {
    const base = Date.now();
    for (let i = 0; i < 25; i += 1) await seed({ customerName: `Person ${String(i).padStart(2, '0')}`, createdAt: new Date(base - i * 60_000) });

    const first = await adminApi.get('').expect(200);
    assert.equal(first.body.data.items.length, 20);
    assert.deepEqual(first.body.data.pagination, { page: 1, limit: 20, total: 25, totalPages: 2 });
    assert.equal(first.body.data.items[0].customerName, 'Person 00');
    assert.equal(first.body.data.items[19].customerName, 'Person 19');

    const second = await adminApi.get('?page=2').expect(200);
    assert.deepEqual(second.body.data.items.map((i) => i.customerName), ['Person 20', 'Person 21', 'Person 22', 'Person 23', 'Person 24']);

    const small = await adminApi.get('?limit=10&page=3').expect(200);
    assert.equal(small.body.data.items.length, 5);
    assert.equal(small.body.data.pagination.totalPages, 3);
  });

  it('list rows contain the table fields only (no full message, notes or version)', async () => {
    await seed({ adminNotes: 'Private note', message: 'A very long private message about the project.' });
    const res = await adminApi.get('').expect(200);
    const [row] = res.body.data.items;
    assert.deepEqual(Object.keys(row).sort(), ['createdAt', 'customerName', 'email', 'id', 'location', 'phone', 'service', 'status', 'updatedAt']);
    assert.ok(!JSON.stringify(res.body).includes('Private note'));
  });

  it('returns an empty list with valid pagination when there are no enquiries', async () => {
    const res = await adminApi.get('').expect(200);
    assert.deepEqual(res.body.data, { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } });
  });

  it('searches by name, email and phone (in any format)', async () => {
    await seed({ customerName: 'Rahul Verma', email: 'rahul@example.com', phone: '+919811122233' });
    await seed({ customerName: 'Priya Shah', email: 'priya@studio.in', phone: '+919900011122' });
    await seed({ customerName: 'John Smith', email: 'john@example.co.uk', phone: '+442079460958' });

    const names = async (q) => (await adminApi.get(`?search=${encodeURIComponent(q)}`).expect(200)).body.data.items.map((i) => i.customerName).sort();
    assert.deepEqual(await names('rahul'), ['Rahul Verma']);
    assert.deepEqual(await names('SHAH'), ['Priya Shah']);
    assert.deepEqual(await names('studio.in'), ['Priya Shah']);
    assert.deepEqual(await names('98111 22233'), ['Rahul Verma']);
    assert.deepEqual(await names('+91 99000-11122'), ['Priya Shah']);
    assert.deepEqual(await names('7946'), ['John Smith']);
    assert.deepEqual(await names('example'), ['John Smith', 'Rahul Verma']);
    assert.deepEqual(await names('nobody'), []);
  });

  it('treats search text literally (no regex injection)', async () => {
    await seed({ customerName: 'Normal Name' });
    const res = await adminApi.get(`?search=${encodeURIComponent('.*')}`).expect(200);
    assert.equal(res.body.data.items.length, 0);
    await adminApi.get(`?search=${encodeURIComponent('(unclosed')}`).expect(200);
  });

  it('filters by status, service and date range, and combines filters', async () => {
    const day = (iso) => new Date(iso);
    await seed({ customerName: 'A', status: 'new', service: 'modular-kitchens', createdAt: day('2026-11-01T10:00:00Z') });
    await seed({ customerName: 'B', status: 'contacted', service: 'modular-kitchens', createdAt: day('2026-11-10T10:00:00Z') });
    await seed({ customerName: 'C', status: 'closed', service: 'false-ceilings', createdAt: day('2026-11-20T10:00:00Z') });
    await seed({ customerName: 'D', status: 'new', service: 'false-ceilings', createdAt: day('2026-11-30T10:00:00Z') });

    const names = async (qs) => (await adminApi.get(`?${qs}`).expect(200)).body.data.items.map((i) => i.customerName).sort().join('');
    assert.equal(await names('status=new'), 'AD');
    assert.equal(await names('service=false-ceilings'), 'CD');
    assert.equal(await names('status=new&service=modular-kitchens'), 'A');
    assert.equal(await names(`from=${encodeURIComponent('2026-11-05T00:00:00.000Z')}`), 'BCD');
    assert.equal(await names(`to=${encodeURIComponent('2026-11-10T23:59:59.999Z')}`), 'AB');
    assert.equal(await names(`from=${encodeURIComponent('2026-11-10T00:00:00+05:30')}&to=${encodeURIComponent('2026-11-20T23:59:59+05:30')}`), 'BC');
  });

  it('rejects invalid query values and unknown query keys', async () => {
    for (const qs of ['status=pending', 'service=plumbing', 'page=0', 'limit=500', 'from=yesterday', 'sort=phone', 'admin=1', 'search[$ne]=x']) {
      const res = await adminApi.get(`?${qs}`).expect(400);
      assert.equal(res.body.success, false, qs);
    }
    const res = await adminApi.get(`?from=${encodeURIComponent('2026-12-01T00:00:00Z')}&to=${encodeURIComponent('2026-11-01T00:00:00Z')}`).expect(400);
    assert.match(res.body.details['query.to'], /start date/);
  });
});

/* ===================================================================== */
describe('GET /api/admin/enquiries/:id', () => {
  it('returns the full enquiry, including message, notes and version', async () => {
    const e = await seed({ message: 'Full message text here.', adminNotes: 'Called once.' });
    const res = await adminApi.get(`/${e.id}`).expect(200);
    const { enquiry } = res.body.data;
    assert.equal(enquiry.id, e.id);
    assert.equal(enquiry.message, 'Full message text here.');
    assert.equal(enquiry.adminNotes, 'Called once.');
    assert.equal(enquiry.version, 0);
    assert.equal(enquiry.source, 'website');
    assert.equal(enquiry._id, undefined);
    assert.equal(enquiry.__v, undefined);
  });

  it('validates the id and returns 404 for a missing enquiry', async () => {
    await adminApi.get('/not-an-id').expect(400);
    const res = await adminApi.get('/6750f0f0f0f0f0f0f0f0f0f0').expect(404);
    assert.equal(res.body.message, 'Enquiry not found.');
  });
});

/* ===================================================================== */
describe('PATCH /api/admin/enquiries/:id/status', () => {
  it('moves through the lifecycle and records the first contact time', async () => {
    const e = await seed();
    const contacted = await adminApi.patch(`/${e.id}/status`, { status: 'contacted' }).expect(200);
    assert.equal(contacted.body.message, 'Enquiry marked as contacted.');
    assert.equal(contacted.body.data.enquiry.status, 'contacted');
    const firstContact = contacted.body.data.enquiry.contactedAt;
    assert.ok(firstContact);

    for (const [status, message] of [
      ['in_progress', 'Enquiry moved to in progress.'],
      ['converted', 'Enquiry marked as converted.'],
      ['closed', 'Enquiry closed.'],
    ]) {
      const res = await adminApi.patch(`/${e.id}/status`, { status }).expect(200);
      assert.equal(res.body.message, message);
      assert.equal(res.body.data.enquiry.contactedAt, firstContact, 'first contact time is kept');
    }

    // Reopen.
    const reopened = await adminApi.patch(`/${e.id}/status`, { status: 'in_progress' }).expect(200);
    assert.equal(reopened.body.data.enquiry.status, 'in_progress');
    assert.equal(reopened.body.data.enquiry.contactedAt, firstContact);
  });

  it('closing a new enquiry directly does not record a contact', async () => {
    const e = await seed();
    const res = await adminApi.patch(`/${e.id}/status`, { status: 'closed' }).expect(200);
    assert.equal(res.body.data.enquiry.contactedAt, null);
  });

  it('rejects invalid statuses and unknown fields', async () => {
    const e = await seed();
    await adminApi.patch(`/${e.id}/status`, { status: 'archived' }).expect(400);
    await adminApi.patch(`/${e.id}/status`, {}).expect(400);
    await adminApi.patch(`/${e.id}/status`, { status: 'closed', adminNotes: 'sneaky' }).expect(400);
    await adminApi.patch(`/${e.id}/status`, { status: 'closed', customerName: 'Changed' }).expect(400);
    const after = await Enquiry.findById(e.id).lean();
    assert.equal(after.status, 'new');
    assert.equal(after.adminNotes, '');
  });

  it('rejects a stale version with 409', async () => {
    const e = await seed();
    await adminApi.patch(`/${e.id}/status`, { status: 'contacted', version: 0 }).expect(200);
    const res = await adminApi.patch(`/${e.id}/status`, { status: 'closed', version: 0 }).expect(409);
    assert.match(res.body.message, /changed elsewhere/);
    assert.equal((await Enquiry.findById(e.id)).status, 'contacted');
  });

  it('404 for a missing enquiry, 400 for a bad id', async () => {
    await adminApi.patch('/6750f0f0f0f0f0f0f0f0f0f0/status', { status: 'closed' }).expect(404);
    await adminApi.patch('/123/status', { status: 'closed' }).expect(400);
  });
});

/* ===================================================================== */
describe('PATCH /api/admin/enquiries/:id/notes', () => {
  it('saves, sanitises and clears internal notes', async () => {
    const e = await seed();
    const saved = await adminApi.patch(`/${e.id}/notes`, { adminNotes: '  Called on Monday.\n<b>Site visit</b> Friday.  ', version: 0 }).expect(200);
    assert.equal(saved.body.message, 'Notes saved.');
    assert.equal(saved.body.data.enquiry.adminNotes, 'Called on Monday.\nSite visit Friday.');
    assert.equal(saved.body.data.enquiry.version, 1);
    assert.equal(saved.body.data.enquiry.status, 'new', 'notes do not change the status');

    const cleared = await adminApi.patch(`/${e.id}/notes`, { adminNotes: '', version: 1 }).expect(200);
    assert.equal(cleared.body.data.enquiry.adminNotes, '');
  });

  it('requires the current version, so another tab cannot be silently overwritten', async () => {
    const e = await seed();
    await adminApi.patch(`/${e.id}/notes`, { adminNotes: 'First tab' }).expect(400);
    await adminApi.patch(`/${e.id}/notes`, { adminNotes: 'First tab', version: 0 }).expect(200);
    const res = await adminApi.patch(`/${e.id}/notes`, { adminNotes: 'Second tab', version: 0 }).expect(409);
    assert.match(res.body.message, /Reload it/);
    assert.equal((await Enquiry.findById(e.id)).adminNotes, 'First tab');
  });

  it('rejects notes that are too long or unknown fields', async () => {
    const e = await seed();
    const res = await adminApi.patch(`/${e.id}/notes`, { adminNotes: 'n'.repeat(2001), version: 0 }).expect(400);
    assert.match(res.body.details.adminNotes, /at most 2000/);
    await adminApi.patch(`/${e.id}/notes`, { adminNotes: 'ok', version: 0, status: 'closed' }).expect(400);
    assert.equal((await Enquiry.findById(e.id)).status, 'new');
  });
});

/* ===================================================================== */
describe('DELETE /api/admin/enquiries/:id', () => {
  it('deletes new and closed enquiries', async () => {
    const fresh = await seed();
    const closed = await seed({ status: 'closed' });
    for (const e of [fresh, closed]) {
      const res = await adminApi.delete(`/${e.id}`).expect(200);
      assert.equal(res.body.message, 'Enquiry deleted.');
      assert.equal(await Enquiry.exists({ _id: e.id }), null);
    }
  });

  it('refuses to delete active or converted enquiries (409) and keeps them', async () => {
    for (const status of ['contacted', 'in_progress', 'converted']) {
      const e = await seed({ status });
      const res = await adminApi.delete(`/${e.id}`).expect(409);
      assert.match(res.body.message, /Only new or closed enquiries can be deleted/);
      assert.ok(await Enquiry.exists({ _id: e.id }), status);
    }
  });

  it('404 for a missing enquiry, 400 for a bad id; other enquiries are untouched', async () => {
    const keep = await seed();
    await adminApi.delete('/6750f0f0f0f0f0f0f0f0f0f0').expect(404);
    await adminApi.delete('/nope').expect(400);
    assert.ok(await Enquiry.exists({ _id: keep.id }));
  });
});

/* ===================================================================== */
describe('GET /api/admin/overview (enquiry statistics)', () => {
  const overview = async () => (await request(app).get('/api/admin/overview').set('Cookie', cookie).expect(200)).body.data;

  it('reports zero counts and an empty 14-day trend with no enquiries', async () => {
    const { enquiries, modules } = await overview();
    assert.equal(enquiries.total, 0);
    assert.deepEqual(enquiries.byStatus, { new: 0, contacted: 0, in_progress: 0, converted: 0, closed: 0 });
    assert.deepEqual(enquiries.recent, []);
    assert.equal(enquiries.trend.length, 14);
    assert.ok(enquiries.trend.every((d) => d.count === 0 && /^\d{4}-\d{2}-\d{2}$/.test(d.date)));
    const module = modules.find((m) => m.key === 'enquiries');
    assert.deepEqual(module, { key: 'enquiries', label: 'Enquiries', available: true, count: 0, new: 0 });
  });

  it('uses real data and updates after status changes', async () => {
    await submit(valid()).expect(201);
    const e2 = await seed({ customerName: 'Second' });
    await seed({ customerName: 'Third', status: 'converted' });

    let data = await overview();
    assert.equal(data.enquiries.total, 3);
    assert.deepEqual(data.enquiries.byStatus, { new: 2, contacted: 0, in_progress: 0, converted: 1, closed: 0 });
    assert.equal(data.modules.find((m) => m.key === 'enquiries').new, 2);

    await adminApi.patch(`/${e2.id}/status`, { status: 'contacted' }).expect(200);
    data = await overview();
    assert.deepEqual(data.enquiries.byStatus, { new: 1, contacted: 1, in_progress: 0, converted: 1, closed: 0 });

    // Today's bar counts all three; the newest are listed first.
    assert.equal(data.enquiries.trend.at(-1).count, 3);
    assert.equal(data.enquiries.recent.length, 3);
    assert.deepEqual(Object.keys(data.enquiries.recent[0]).sort(), ['createdAt', 'customerName', 'id', 'location', 'service', 'status']);
    assert.ok(!JSON.stringify(data.enquiries.recent).includes('@'), 'recent list has no contact details');
  });

  it('recent shows the 5 newest; the trend ignores enquiries older than 14 days', async () => {
    const now = Date.now();
    for (let i = 0; i < 7; i += 1) await seed({ customerName: `R${i}`, createdAt: new Date(now - i * 3_600_000) });
    await seed({ customerName: 'Old', createdAt: new Date(now - 30 * 86_400_000) });
    const { enquiries } = await overview();
    assert.equal(enquiries.total, 8);
    assert.deepEqual(enquiries.recent.map((r) => r.customerName), ['R0', 'R1', 'R2', 'R3', 'R4']);
    assert.equal(enquiries.trend.reduce((sum, d) => sum + d.count, 0), 7);
  });

  it('project and gallery counts are still reported', async () => {
    const { modules } = await overview();
    assert.deepEqual(modules.map((m) => m.key), ['projects', 'gallery', 'enquiries', 'testimonials', 'services']);
    for (const m of modules.slice(0, 2)) assert.equal(m.available, true);
  });
});

/* ===================================================================== */
describe('enquiry configuration', () => {
  it('server, client and initial service lists match', async () => {
    const { ENQUIRY_SERVICES, ENQUIRY_STATUSES, DELETABLE_ENQUIRY_STATUSES, ENQUIRY_LIMITS } = await import('../src/constants/enquiry.js');
    const client = await import(new URL('../../client/src/config/enquiry.js', import.meta.url));
    const { INITIAL_SERVICES } = await import('../src/data/initialServices.js');

    assert.deepEqual(client.ENQUIRY_SERVICE_OPTIONS, ENQUIRY_SERVICES.map((s) => ({ ...s })));
    assert.deepEqual(client.ENQUIRY_STATUS_OPTIONS.map((s) => s.value), [...ENQUIRY_STATUSES]);
    assert.deepEqual(client.DELETABLE_ENQUIRY_STATUSES, [...DELETABLE_ENQUIRY_STATUSES]);
    for (const key of ['customerName', 'email', 'location', 'message', 'messageMin', 'adminNotes']) {
      assert.equal(client.ENQUIRY_LIMITS[key], ENQUIRY_LIMITS[key], key);
    }
    // Every initial service (seeded into the database) can be chosen, with the same name.
    assert.deepEqual(
      INITIAL_SERVICES.map((s) => ({ value: s.slug, label: s.title })),
      ENQUIRY_SERVICES.filter((s) => s.value !== 'other').map((s) => ({ ...s })),
    );
  });

  it('client and server phone rules agree', async () => {
    const { normalizePhone } = await import('../src/utils/phone.js');
    const client = await import(new URL('../../client/src/config/enquiry.js', import.meta.url));
    const samples = ['9876543210', '+91 98765 43210', '0 98765 43210', '919876543210', '+44 20 7946 0958', '12345', '5876543210', '+0123', '', 'abc', ' 98765-43210 '];
    for (const sample of samples) assert.equal(client.normalizePhone(sample), normalizePhone(sample), sample);
  });
});
