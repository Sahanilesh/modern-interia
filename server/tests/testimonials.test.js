import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Phase 3E: testimonials API (admin + public).
 * Runs against a throwaway in-memory MongoDB; never touches Atlas.
 */
let mongo;
let app;
let db;
let Testimonial;
let cookie;

before(async () => {
  ({ mongo } = await startTestEnv());
  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { Admin } = await import('../src/models/Admin.js');
  ({ Testimonial } = await import('../src/models/Testimonial.js'));
  const { hashPassword } = await import('../src/services/passwordService.js');

  await db.connectDB(process.env.MONGODB_URI);
  await Promise.all([Admin.init(), Testimonial.init()]);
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
  await Testimonial.deleteMany({});
});

/* ---------- helpers ---------- */
const BASE = '/api/admin/testimonials';
const MISSING_ID = '507f1f77bcf86cd799439011';

const admin = () => ({
  get: (url) => request(app).get(url).set('Cookie', cookie),
  post: (url) => request(app).post(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  patch: (url) => request(app).patch(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  delete: (url) => request(app).delete(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
});

const valid = (overrides = {}) => ({
  customerName: 'Asha Mehta',
  review: 'The team redesigned our flat beautifully and finished on time.',
  rating: 5,
  ...overrides,
});

const published = (overrides = {}) => valid({ status: 'published', permissionConfirmed: true, ...overrides });

async function create(overrides = {}) {
  const res = await admin().post(BASE).send(valid(overrides)).expect(201);
  return res.body.data.testimonial;
}

/* ================================================================== */

describe('testimonial model', () => {
  it('requires name, review and an integer rating from 1 to 5', async () => {
    const err = await new Testimonial({ rating: 2.5 }).validate().catch((e) => e);
    assert.ok(err.errors.customerName);
    assert.ok(err.errors.review);
    assert.match(err.errors.rating.message, /whole number/);
    for (const rating of [0, 6]) {
      const e = await new Testimonial(valid({ rating })).validate().catch((x) => x);
      assert.ok(e.errors.rating, `rating ${rating} must be rejected`);
    }
  });

  it('defaults to an unfeatured draft and refuses to publish without permission confirmed', async () => {
    const t = new Testimonial(valid());
    assert.equal(t.status, 'draft');
    assert.equal(t.featured, false);
    assert.equal(t.permissionConfirmed, false);
    t.status = 'published';
    const err = await t.validate().catch((e) => e);
    assert.match(err.errors.permissionConfirmed.message, /genuine review/);
  });
});

describe('admin testimonials: authentication', () => {
  it('rejects every admin endpoint without a session', async () => {
    const anon = request(app);
    await anon.get(BASE).expect(401);
    await anon.get(`${BASE}/${MISSING_ID}`).expect(401);
    await anon.post(BASE).set('Origin', TEST_CLIENT_URL).send(valid()).expect(401);
    await anon.patch(`${BASE}/${MISSING_ID}`).set('Origin', TEST_CLIENT_URL).send({ rating: 4 }).expect(401);
    await anon.patch(`${BASE}/${MISSING_ID}/status`).set('Origin', TEST_CLIENT_URL).send({ status: 'published' }).expect(401);
    await anon.patch(`${BASE}/${MISSING_ID}/featured`).set('Origin', TEST_CLIENT_URL).send({ featured: true }).expect(401);
    await anon.patch(`${BASE}/${MISSING_ID}/order`).set('Origin', TEST_CLIENT_URL).send({ displayOrder: 1 }).expect(401);
    await anon.delete(`${BASE}/${MISSING_ID}`).set('Origin', TEST_CLIENT_URL).expect(401);
    assert.equal(await Testimonial.countDocuments(), 0);
  });

  it('rejects cross-site writes even with a valid session', async () => {
    await request(app).post(BASE).set('Cookie', cookie).set('Origin', 'https://evil.example').send(valid()).expect(403);
    assert.equal(await Testimonial.countDocuments(), 0);
  });

  it('the public API has no write methods', async () => {
    for (const method of ['post', 'patch', 'put', 'delete']) {
      await request(app)[method]('/api/testimonials').set('Origin', TEST_CLIENT_URL).send(valid()).expect(404);
    }
    assert.equal(await Testimonial.countDocuments(), 0);
  });
});

describe('admin testimonials: create', () => {
  it('creates a draft by default (not featured, publishedAt empty)', async () => {
    const res = await admin().post(BASE).send(valid({ designation: 'Homeowner', projectType: 'Home interiors', location: 'Andheri, Mumbai' })).expect(201);
    const t = res.body.data.testimonial;
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'Testimonial created.');
    assert.match(t.id, /^[a-f\d]{24}$/);
    assert.deepEqual(
      [t.status, t.featured, t.displayOrder, t.permissionConfirmed, t.publishedAt],
      ['draft', false, 0, false, null],
    );
    assert.deepEqual([t.designation, t.projectType, t.location], ['Homeowner', 'Home interiors', 'Andheri, Mumbai']);
    assert.equal(t.__v, undefined);
    assert.equal(t._id, undefined);
  });

  it('publishes only when explicitly asked AND permission is confirmed', async () => {
    const res = await admin().post(BASE).send(valid({ status: 'published' })).expect(400);
    assert.match(res.body.details.permissionConfirmed, /genuine review/);
    assert.equal(await Testimonial.countDocuments(), 0);

    const ok = await admin().post(BASE).send(published()).expect(201);
    assert.equal(ok.body.data.testimonial.status, 'published');
    assert.ok(ok.body.data.testimonial.publishedAt);
  });

  it('accepts ratings 1 and 5; rejects 0, 6, decimals, strings and missing', async () => {
    for (const rating of [1, 5]) await admin().post(BASE).send(valid({ rating })).expect(201);
    for (const rating of [0, 6, 4.5, '5', null, -1]) {
      const res = await admin().post(BASE).send(valid({ rating })).expect(400);
      assert.ok(res.body.details.rating, `rating ${JSON.stringify(rating)} must be rejected`);
    }
    const { rating: _omit, ...noRating } = valid();
    const res = await admin().post(BASE).send(noRating).expect(400);
    assert.ok(res.body.details.rating);
    assert.equal(await Testimonial.countDocuments(), 2);
  });

  it('rejects missing, empty, whitespace-only, HTML-only and too-short reviews', async () => {
    for (const review of [undefined, '', '     ', '<b></b><i></i>', 'Too short']) {
      const res = await admin().post(BASE).send(valid({ review })).expect(400);
      assert.ok(res.body.details.review, `review ${JSON.stringify(review)} must be rejected`);
    }
    const tooLong = await admin().post(BASE).send(valid({ review: 'x'.repeat(1001) })).expect(400);
    assert.match(tooLong.body.details.review, /at most 1000/);
  });

  it('validates required name, field lengths, status and types', async () => {
    const cases = [
      [{ customerName: '' }, 'customerName'],
      [{ customerName: 'x'.repeat(81) }, 'customerName'],
      [{ designation: 'x'.repeat(81) }, 'designation'],
      [{ projectType: 'x'.repeat(81) }, 'projectType'],
      [{ location: 'x'.repeat(121) }, 'location'],
      [{ status: 'archived' }, 'status'],
      [{ status: 'PUBLISHED' }, 'status'],
      [{ featured: 'yes' }, 'featured'],
      [{ displayOrder: -1 }, 'displayOrder'],
      [{ displayOrder: 1.5 }, 'displayOrder'],
      [{ displayOrder: 10000 }, 'displayOrder'],
      [{ permissionConfirmed: 'true' }, 'permissionConfirmed'],
    ];
    for (const [overrides, field] of cases) {
      const res = await admin().post(BASE).send(valid(overrides)).expect(400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.details[field], `${JSON.stringify(overrides)} must fail on ${field}`);
    }
    assert.equal(await Testimonial.countDocuments(), 0);
  });

  it('rejects unknown fields and operator objects (no mass assignment)', async () => {
    for (const extra of [{ publishedAt: '2020-01-01' }, { _id: MISSING_ID }, { createdAt: '2020-01-01' }, { isAdmin: true }]) {
      await admin().post(BASE).send(valid(extra)).expect(400);
    }
    await admin().post(BASE).send(valid({ customerName: { $gt: '' } })).expect(400);
    await admin().post(BASE).send(valid({ rating: { $gt: 0 } })).expect(400);
    assert.equal(await Testimonial.countDocuments(), 0);
  });

  it('strips HTML tags and control characters; keeps line breaks in the review', async () => {
    const t = await create({
      customerName: '<script>alert(1)</script>Ravi\u0007 Kumar',
      review: 'Great <img src=x onerror=alert(1)>work.\r\n\r\nWould recommend <b>them</b>!',
      location: '  Thane   West ',
    });
    assert.equal(t.customerName, 'alert(1)Ravi Kumar');
    assert.equal(t.review, 'Great work.\n\nWould recommend them!');
    assert.equal(t.location, 'Thane West');
    assert.ok(!JSON.stringify(t).includes('<'));
  });

  it('rejects malformed JSON', async () => {
    const res = await admin().post(BASE).set('Content-Type', 'application/json').send('{"customerName":').expect(400);
    assert.equal(res.body.success, false);
  });
});

describe('admin testimonials: read, edit, status, featured, order, delete', () => {
  it('gets one testimonial; 404 for a missing id; 400 for an invalid id', async () => {
    const t = await create();
    const res = await admin().get(`${BASE}/${t.id}`).expect(200);
    assert.equal(res.body.data.testimonial.customerName, 'Asha Mehta');
    const missing = await admin().get(`${BASE}/${MISSING_ID}`).expect(404);
    assert.equal(missing.body.message, 'Testimonial not found.');
    for (const bad of ['123', 'not-an-id', `${MISSING_ID}x`]) {
      const r = await admin().get(`${BASE}/${bad}`).expect(400);
      assert.ok(r.body.details['params.id']);
    }
  });

  it('edits only the fields sent; other fields stay unchanged', async () => {
    const t = await create({ designation: 'Homeowner', location: 'Pune' });
    const res = await admin().patch(`${BASE}/${t.id}`).send({ rating: 4, location: '' }).expect(200);
    const u = res.body.data.testimonial;
    assert.equal(res.body.message, 'Testimonial saved.');
    assert.deepEqual([u.rating, u.location, u.designation, u.review, u.status], [4, '', 'Homeowner', t.review, 'draft']);
  });

  it('rejects invalid edits, empty edits, unknown fields and missing records', async () => {
    const t = await create();
    await admin().patch(`${BASE}/${t.id}`).send({}).expect(400);
    await admin().patch(`${BASE}/${t.id}`).send({ rating: 7 }).expect(400);
    await admin().patch(`${BASE}/${t.id}`).send({ review: '   ' }).expect(400);
    await admin().patch(`${BASE}/${t.id}`).send({ publishedAt: null }).expect(400);
    await admin().patch(`${BASE}/${MISSING_ID}`).send({ rating: 4 }).expect(404);
    await admin().patch('/api/admin/testimonials/abc').send({ rating: 4 }).expect(400);
    const unchanged = await Testimonial.findById(t.id).lean();
    assert.equal(unchanged.rating, 5);
  });

  it('cannot be published through an edit unless permission is (or was) confirmed', async () => {
    const t = await create();
    const res = await admin().patch(`${BASE}/${t.id}`).send({ status: 'published' }).expect(400);
    assert.ok(res.body.details.permissionConfirmed);
    const ok = await admin().patch(`${BASE}/${t.id}`).send({ status: 'published', permissionConfirmed: true }).expect(200);
    assert.equal(ok.body.data.testimonial.status, 'published');
    // Withdrawing permission from a published testimonial is a conflicting change: refused.
    await admin().patch(`${BASE}/${t.id}`).send({ permissionConfirmed: false }).expect(400);
  });

  it('publishes and unpublishes through /status; publishedAt is kept', async () => {
    const t = await create({ permissionConfirmed: true });
    const pub = await admin().patch(`${BASE}/${t.id}/status`).send({ status: 'published' }).expect(200);
    assert.equal(pub.body.message, 'Testimonial published.');
    const firstPublishedAt = pub.body.data.testimonial.publishedAt;
    assert.ok(firstPublishedAt);

    const draft = await admin().patch(`${BASE}/${t.id}/status`).send({ status: 'draft' }).expect(200);
    assert.equal(draft.body.message, 'Testimonial moved to drafts.');
    assert.equal(draft.body.data.testimonial.status, 'draft');
    const again = await admin().patch(`${BASE}/${t.id}/status`).send({ status: 'published' }).expect(200);
    assert.equal(again.body.data.testimonial.publishedAt, firstPublishedAt);
  });

  it('/status refuses to publish without permission, and validates its body', async () => {
    const t = await create();
    const res = await admin().patch(`${BASE}/${t.id}/status`).send({ status: 'published' }).expect(400);
    assert.match(res.body.message, /genuine review/);
    await admin().patch(`${BASE}/${t.id}/status`).send({ status: 'live' }).expect(400);
    await admin().patch(`${BASE}/${t.id}/status`).send({ status: 'draft', featured: true }).expect(400);
    await admin().patch(`${BASE}/${MISSING_ID}/status`).send({ status: 'draft' }).expect(404);
    assert.equal((await Testimonial.findById(t.id).lean()).status, 'draft');
  });

  it('toggles featured through /featured with validation', async () => {
    const t = await create();
    const on = await admin().patch(`${BASE}/${t.id}/featured`).send({ featured: true }).expect(200);
    assert.equal(on.body.message, 'Testimonial marked as featured.');
    assert.equal(on.body.data.testimonial.featured, true);
    const off = await admin().patch(`${BASE}/${t.id}/featured`).send({ featured: false }).expect(200);
    assert.equal(off.body.message, 'Testimonial removed from featured.');
    await admin().patch(`${BASE}/${t.id}/featured`).send({ featured: 'true' }).expect(400);
    await admin().patch(`${BASE}/${t.id}/featured`).send({}).expect(400);
    await admin().patch(`${BASE}/${MISSING_ID}/featured`).send({ featured: true }).expect(404);
  });

  it('updates display order through /order with validation', async () => {
    const t = await create();
    const res = await admin().patch(`${BASE}/${t.id}/order`).send({ displayOrder: 3 }).expect(200);
    assert.equal(res.body.data.testimonial.displayOrder, 3);
    for (const displayOrder of [-1, 2.5, 10000, '3']) {
      await admin().patch(`${BASE}/${t.id}/order`).send({ displayOrder }).expect(400);
    }
    await admin().patch(`${BASE}/${MISSING_ID}/order`).send({ displayOrder: 1 }).expect(404);
  });

  it('a concurrent change is reported as 409 instead of being overwritten', async () => {
    const t = await create();
    const { updateTestimonial } = await import('../src/services/testimonialService.js');
    const stale = await Testimonial.findById(t.id);
    await admin().patch(`${BASE}/${t.id}`).send({ rating: 3 }).expect(200);
    stale.rating = 1;
    await assert.rejects(stale.save(), (e) => e.name === 'VersionError');
    // The service turns VersionError into a friendly 409.
    const original = Testimonial.findById;
    Testimonial.findById = async () => stale;
    try {
      await assert.rejects(updateTestimonial(t.id, { rating: 2 }), (e) => e.statusCode === 409);
    } finally {
      Testimonial.findById = original;
    }
  });

  it('deletes a testimonial; deleting again or a missing id is 404', async () => {
    const t = await create();
    const res = await admin().delete(`${BASE}/${t.id}`).expect(200);
    assert.deepEqual(res.body, { success: true, message: 'Testimonial deleted.' });
    assert.equal(await Testimonial.countDocuments(), 0);
    await admin().delete(`${BASE}/${t.id}`).expect(404);
    await admin().delete(`${BASE}/nope`).expect(400);
  });
});

describe('admin testimonials: listing', () => {
  async function seed() {
    const docs = [
      { customerName: 'Asha Mehta', review: 'Lovely modular kitchen, very neat finish.', rating: 5, location: 'Andheri', projectType: 'Modular kitchen', featured: true },
      { customerName: 'Ravi Kumar', review: 'Office fit-out delivered before the deadline.', rating: 4, location: 'Powai', projectType: 'Office interiors' },
      { customerName: 'Neha (C++ fan)', review: 'Good work on the false ceiling overall.', rating: 3, location: 'Thane', projectType: 'False ceiling' },
    ];
    for (const d of docs) await Testimonial.create({ ...d, status: 'published', permissionConfirmed: true });
    for (let i = 0; i < 12; i += 1) {
      await Testimonial.create({ customerName: `Draft client ${i}`, review: 'A draft testimonial waiting for approval.', rating: (i % 5) + 1 });
    }
  }

  it('paginates with totals and validates paging values', async () => {
    await seed();
    const p1 = await admin().get(`${BASE}?limit=10`).expect(200);
    assert.deepEqual(p1.body.data.pagination, { page: 1, limit: 10, total: 15, totalPages: 2 });
    assert.equal(p1.body.data.items.length, 10);
    const p2 = await admin().get(`${BASE}?limit=10&page=2`).expect(200);
    assert.equal(p2.body.data.items.length, 5);
    const ids = new Set([...p1.body.data.items, ...p2.body.data.items].map((t) => t.id));
    assert.equal(ids.size, 15, 'pages must not overlap');
    await admin().get(`${BASE}?limit=51`).expect(400);
    await admin().get(`${BASE}?page=0`).expect(400);
  });

  it('filters by status, rating and featured', async () => {
    await seed();
    const get = async (q) => (await admin().get(`${BASE}?${q}&limit=50`).expect(200)).body.data;
    assert.equal((await get('status=published')).pagination.total, 3);
    assert.equal((await get('status=draft')).pagination.total, 12);
    const fives = await get('rating=5');
    assert.ok(fives.items.every((t) => t.rating === 5));
    assert.equal(fives.pagination.total, 1 + 2);
    assert.equal((await get('featured=true')).pagination.total, 1);
    assert.equal((await get('featured=false')).pagination.total, 14);
    assert.equal((await get('status=published&rating=4')).items[0].customerName, 'Ravi Kumar');
  });

  it('searches name, review, location and project type (case-insensitive, regex-safe)', async () => {
    await seed();
    const names = async (search) =>
      (await admin().get(`${BASE}?search=${encodeURIComponent(search)}`).expect(200)).body.data.items.map((t) => t.customerName);
    assert.deepEqual(await names('asha'), ['Asha Mehta']);
    assert.deepEqual(await names('DEADLINE'), ['Ravi Kumar']);
    assert.deepEqual(await names('thane'), ['Neha (C++ fan)']);
    assert.deepEqual(await names('modular KITCHEN'), ['Asha Mehta']);
    assert.deepEqual(await names('C++'), ['Neha (C++ fan)']);
    assert.deepEqual(await names('.*'), []);
  });

  it('rejects invalid or injected query parameters', async () => {
    for (const q of [
      'status=archived',
      'rating=0',
      'rating=6',
      'rating=4.5',
      'rating=abc',
      'featured=yes',
      'sort=password',
      'search[$ne]=x',
      'status[$ne]=draft',
      'rating[$gt]=0',
      'unknown=1',
      `search=${'x'.repeat(101)}`,
    ]) {
      const res = await admin().get(`${BASE}?${q}`);
      assert.equal(res.status, 400, `${q} must be rejected`);
    }
  });
});

describe('public testimonials API', () => {
  it('returns published testimonials only, without admin-only fields', async () => {
    await Testimonial.create(valid({ customerName: 'Draft Person' }));
    await Testimonial.create(published({ customerName: 'Live Person', designation: 'Homeowner', location: 'Bandra' }));
    const res = await request(app).get('/api/testimonials').expect(200);
    const { items, pagination } = res.body.data;
    assert.deepEqual(items.map((t) => t.customerName), ['Live Person']);
    assert.equal(pagination.total, 1);
    assert.deepEqual(Object.keys(items[0]).sort(), ['customerName', 'designation', 'featured', 'id', 'location', 'projectType', 'rating', 'review'].sort());
    const raw = JSON.stringify(res.body);
    for (const forbidden of ['status', 'permissionConfirmed', 'displayOrder', 'publishedAt', 'createdAt', 'updatedAt', '__v', 'Draft Person']) {
      assert.ok(!raw.includes(forbidden), `public response must not include ${forbidden}`);
    }
  });

  it('orders featured first, then display order, then newest', async () => {
    await Testimonial.create(published({ customerName: 'Order 2', displayOrder: 2 }));
    await Testimonial.create(published({ customerName: 'Order 1', displayOrder: 1 }));
    await Testimonial.create(published({ customerName: 'Featured 5', displayOrder: 5, featured: true }));
    await Testimonial.create(published({ customerName: 'Order 1 newer', displayOrder: 1 }));
    const names = (await request(app).get('/api/testimonials').expect(200)).body.data.items.map((t) => t.customerName);
    assert.deepEqual(names, ['Featured 5', 'Order 1 newer', 'Order 1', 'Order 2']);
  });

  it('filters by featured and paginates', async () => {
    for (let i = 0; i < 8; i += 1) await Testimonial.create(published({ customerName: `Client ${i}`, featured: i < 2 }));
    const featured = (await request(app).get('/api/testimonials?featured=true').expect(200)).body.data;
    assert.equal(featured.pagination.total, 2);
    assert.ok(featured.items.every((t) => t.featured));
    const page2 = (await request(app).get('/api/testimonials?limit=6&page=2').expect(200)).body.data;
    assert.deepEqual([page2.items.length, page2.pagination.totalPages], [2, 2]);
    await request(app).get('/api/testimonials?limit=25').expect(400);
  });

  it('cannot be tricked into returning drafts', async () => {
    await Testimonial.create(valid({ customerName: 'Hidden', featured: true }));
    for (const q of ['status=draft', 'status[$ne]=published', 'featured[$ne]=x', 'search=Hidden', 'includeDrafts=true']) {
      await request(app).get(`/api/testimonials?${q}`).expect(400);
    }
    const res = await request(app).get('/api/testimonials?featured=true').expect(200);
    assert.deepEqual(res.body.data.items, []);
  });

  it('unpublishing removes a testimonial from the public API immediately', async () => {
    const t = await Testimonial.create(published({ customerName: 'Soon hidden' }));
    assert.equal((await request(app).get('/api/testimonials').expect(200)).body.data.items.length, 1);
    await admin().patch(`${BASE}/${t.id}/status`).send({ status: 'draft' }).expect(200);
    assert.equal((await request(app).get('/api/testimonials').expect(200)).body.data.items.length, 0);
  });
});

describe('overview and shared config', () => {
  it('overview reports real testimonial counts', async () => {
    await Testimonial.create(published());
    await Testimonial.create(published());
    await Testimonial.create(valid());
    const res = await admin().get('/api/admin/overview').expect(200);
    const module = res.body.data.modules.find((m) => m.key === 'testimonials');
    assert.deepEqual(module, { key: 'testimonials', label: 'Testimonials', available: true, count: 3, published: 2, drafts: 1 });
  });

  it('server and client testimonial limits match', async () => {
    const { TESTIMONIAL_LIMITS, TESTIMONIAL_STATUSES } = await import('../src/constants/testimonials.js');
    const client = await import(new URL('../../client/src/config/testimonials.js', import.meta.url));
    assert.deepEqual(client.TESTIMONIAL_LIMITS, { ...TESTIMONIAL_LIMITS });
    assert.deepEqual(client.TESTIMONIAL_STATUSES, [...TESTIMONIAL_STATUSES]);
  });
});
