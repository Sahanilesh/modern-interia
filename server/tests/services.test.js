import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Phase 3F: services API (admin + public), service images and the seed.
 *
 * Cloudinary is NEVER called: imageStorage.upload/destroy are replaced with an
 * in-memory fake that records every call, so the tests can prove exactly which
 * images were uploaded and deleted (or not) in each scenario.
 */
const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let mongo;
let uri;
let app;
let db;
let Service;
let GalleryItem;
let Project;
let cookie;
let deleteUnusedServiceImages;
let seedInitialServices;
let INITIAL_SERVICES;

const SERVICES = 'modern-interia/services';
const GALLERY = 'modern-interia/gallery';
const PROJECTS = 'modern-interia/projects';
const fake = {
  counter: 0,
  uploads: [],
  destroyed: [],
  failUpload: false,
  failDestroy: false,
  onUpload: null,
  reset() {
    Object.assign(this, { uploads: [], destroyed: [], failUpload: false, failDestroy: false, onUpload: null });
  },
};

before(async () => {
  ({ mongo, uri } = await startTestEnv());
  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { Admin } = await import('../src/models/Admin.js');
  ({ Service } = await import('../src/models/Service.js'));
  ({ GalleryItem } = await import('../src/models/GalleryItem.js'));
  ({ Project } = await import('../src/models/Project.js'));
  ({ deleteUnusedServiceImages, seedInitialServices } = await import('../src/services/serviceService.js'));
  ({ INITIAL_SERVICES } = await import('../src/data/initialServices.js'));
  const { hashPassword } = await import('../src/services/passwordService.js');
  const { imageStorage } = await import('../src/services/imageStorage.js');

  imageStorage.upload = async (_buffer, { folder }) => {
    if (fake.failUpload) throw new Error('simulated Cloudinary outage');
    if (fake.onUpload) await fake.onUpload();
    fake.counter += 1;
    const publicId = `${folder}/test-${fake.counter}`;
    fake.uploads.push(publicId);
    return { publicId, secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.jpg`, width: 1600, height: 1200 };
  };
  imageStorage.destroy = async (publicId) => {
    if (fake.failDestroy) throw new Error('simulated delete failure');
    fake.destroyed.push(publicId);
  };

  await db.connectDB(process.env.MONGODB_URI);
  await Promise.all([Admin.init(), Service.init(), GalleryItem.init(), Project.init()]);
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
  fake.reset();
  await Service.deleteMany({});
});

/* ---------- helpers ---------- */
const BASE = '/api/admin/services';
const MISSING_ID = '507f1f77bcf86cd799439011';
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const jpeg = (name = 'photo.jpg') => [JPEG, { filename: name, contentType: 'image/jpeg' }];

const admin = () => ({
  get: (url) => request(app).get(url).set('Cookie', cookie),
  post: (url) => request(app).post(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  patch: (url) => request(app).patch(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  delete: (url) => request(app).delete(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
});

const valid = (overrides = {}) => ({
  title: 'Modular Kitchens',
  shortDescription: 'Practical, beautiful kitchens planned around how you cook.',
  ...overrides,
});

function multipart(req, data, file) {
  req.field('data', JSON.stringify(data));
  if (file) req.attach('image', ...file);
  return req;
}

async function create(overrides = {}, file) {
  const req = admin().post(BASE);
  const res = await (file ? multipart(req, valid(overrides), file) : req.send(valid(overrides))).expect(201);
  return res.body.data.service;
}

const stored = (publicId) => ({
  secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.jpg`,
  publicId,
  width: 100,
  height: 100,
});

/* ================================================================== */

describe('service model', () => {
  it('requires title, slug and short description; limits features; validates status', async () => {
    const err = await new Service({ status: 'live', features: Array(13).fill('x') }).validate().catch((e) => e);
    for (const field of ['title', 'slug', 'shortDescription', 'status', 'features']) assert.ok(err.errors[field], field);
  });

  it('defaults to an unfeatured draft without an image', () => {
    const s = new Service(valid({ slug: 'x' }));
    assert.deepEqual([s.status, s.featured, s.displayOrder, s.coverImage, s.publishedAt], ['draft', false, 0, null, null]);
  });

  it('rejects non-Cloudinary image URLs and enforces unique slugs', async () => {
    const bad = new Service(valid({ slug: 'a', coverImage: { secureUrl: 'https://evil.example/a.jpg', publicId: 'x' } }));
    const err = await bad.validate().catch((e) => e);
    assert.ok(err.errors['coverImage.secureUrl']);
    await Service.create(valid({ slug: 'dup' }));
    await assert.rejects(Service.create(valid({ slug: 'dup' })), (e) => e.code === 11000);
  });
});

describe('admin services: authentication', () => {
  it('rejects every admin endpoint without a session, before any upload happens', async () => {
    const anon = request(app);
    const origin = (r) => r.set('Origin', TEST_CLIENT_URL);
    await anon.get(BASE).expect(401);
    await anon.get(`${BASE}/${MISSING_ID}`).expect(401);
    await multipart(origin(anon.post(BASE)), valid(), jpeg()).expect(401);
    await multipart(origin(anon.patch(`${BASE}/${MISSING_ID}`)), { title: 'x' }, jpeg()).expect(401);
    await origin(anon.patch(`${BASE}/${MISSING_ID}/status`)).send({ status: 'published' }).expect(401);
    await origin(anon.patch(`${BASE}/${MISSING_ID}/featured`)).send({ featured: true }).expect(401);
    await origin(anon.patch(`${BASE}/${MISSING_ID}/order`)).send({ displayOrder: 1 }).expect(401);
    await origin(anon.delete(`${BASE}/${MISSING_ID}`)).expect(401);
    assert.deepEqual(fake.uploads, []);
    assert.equal(await Service.countDocuments(), 0);
  });

  it('rejects cross-site writes even with a valid session', async () => {
    await request(app).post(BASE).set('Cookie', cookie).set('Origin', 'https://evil.example').send(valid()).expect(403);
    assert.equal(await Service.countDocuments(), 0);
  });

  it('the public API has no write methods', async () => {
    for (const method of ['post', 'patch', 'put', 'delete']) {
      await request(app)[method]('/api/services').set('Origin', TEST_CLIENT_URL).send(valid()).expect(404);
    }
    assert.equal(await Service.countDocuments(), 0);
  });
});

describe('admin services: create', () => {
  it('creates a draft (JSON, no image) with a slug generated from the title', async () => {
    const res = await admin().post(BASE).send(valid({ category: 'Residential', features: ['Cabinets', 'Countertops'] })).expect(201);
    const s = res.body.data.service;
    assert.equal(res.body.message, 'Service created.');
    assert.deepEqual(
      [s.slug, s.status, s.featured, s.displayOrder, s.coverImage, s.publishedAt],
      ['modular-kitchens', 'draft', false, 0, null, null],
    );
    assert.deepEqual(s.features, ['Cabinets', 'Countertops']);
    assert.equal(s.category, 'Residential');
    assert.equal(s._id, undefined);
  });

  it('publishes only when explicitly asked (publishedAt set)', async () => {
    const s = await create({ status: 'published' });
    assert.equal(s.status, 'published');
    assert.ok(s.publishedAt);
  });

  it('creates with a cover image uploaded into the SERVICES folder (multipart)', async () => {
    const s = await create({ coverImageAlt: 'A white modular kitchen' }, jpeg());
    assert.deepEqual(fake.uploads, [`${SERVICES}/test-${fake.counter}`]);
    assert.equal(s.coverImage.publicId, fake.uploads[0]);
    assert.equal(s.coverImage.alt, 'A white modular kitchen');
    assert.match(s.coverImage.secureUrl, /^https:\/\/res\.cloudinary\.com\//);
  });

  it('auto-generated slugs never clash; an explicit duplicate slug is a 409 on the slug field', async () => {
    const a = await create();
    const b = await create();
    assert.deepEqual([a.slug, b.slug], ['modular-kitchens', 'modular-kitchens-2']);
    const res = await admin().post(BASE).send(valid({ slug: 'modular-kitchens' })).expect(409);
    assert.match(res.body.details.slug, /already used/);
    assert.equal(await Service.countDocuments(), 2);
  });

  it('validates slugs (format, reserved words) and normalises case', async () => {
    for (const slug of ['Bad Slug', 'a--b', '-a', 'new', 'x'.repeat(101), '']) {
      const res = await admin().post(BASE).send(valid({ slug })).expect(400);
      assert.ok(res.body.details.slug, `slug ${JSON.stringify(slug)} must be rejected`);
    }
    const s = await create({ slug: 'False-Ceilings' });
    assert.equal(s.slug, 'false-ceilings');
  });

  it('validates required fields, lengths, status, featured, order and features', async () => {
    const cases = [
      [{ title: '' }, 'title'],
      [{ title: 'x'.repeat(81) }, 'title'],
      [{ shortDescription: '   ' }, 'shortDescription'],
      [{ shortDescription: 'x'.repeat(201) }, 'shortDescription'],
      [{ description: 'x'.repeat(3001) }, 'description'],
      [{ category: 'x'.repeat(61) }, 'category'],
      [{ status: 'archived' }, 'status'],
      [{ featured: 'yes' }, 'featured'],
      [{ displayOrder: -1 }, 'displayOrder'],
      [{ displayOrder: 1.5 }, 'displayOrder'],
      [{ features: 'one, two' }, 'features'],
      [{ features: Array.from({ length: 13 }, (_, i) => `Feature ${i}`) }, 'features'],
      [{ features: ['x'.repeat(121)] }, 'features.0'],
      [{ coverImageAlt: 'x'.repeat(201) }, 'coverImageAlt'],
    ];
    for (const [overrides, field] of cases) {
      const res = await admin().post(BASE).send(valid(overrides)).expect(400);
      assert.ok(res.body.details[field], `${JSON.stringify(overrides).slice(0, 60)} must fail on ${field}; got ${JSON.stringify(res.body.details)}`);
    }
    assert.equal(await Service.countDocuments(), 0);
  });

  it('cleans features: trims, drops blanks and case-insensitive duplicates', async () => {
    const s = await create({ features: ['  Cabinets ', '', 'cabinets', '<b>Tall units</b>', '   '] });
    assert.deepEqual(s.features, ['Cabinets', 'Tall units']);
  });

  it('prevents mass assignment: unknown fields, image objects and operators are rejected', async () => {
    for (const extra of [
      { coverImage: stored(`${SERVICES}/x`) },
      { publishedAt: '2020-01-01' },
      { removeCoverImage: true },
      { _id: MISSING_ID },
      { title: { $gt: '' } },
    ]) {
      await admin().post(BASE).send(valid(extra)).expect(400);
    }
    assert.equal(await Service.countDocuments(), 0);
  });

  it('strips HTML/control characters from text and keeps paragraphs in the description', async () => {
    const s = await create({
      title: '<script>x</script>Home\u0007 Interiors',
      description: 'First <img src=x onerror=alert(1)>paragraph.\r\n\r\nSecond.',
    });
    assert.equal(s.title, 'xHome Interiors');
    assert.equal(s.description, 'First paragraph.\n\nSecond.');
  });

  it('validates fields BEFORE uploading: an invalid form never reaches Cloudinary', async () => {
    await multipart(admin().post(BASE), valid({ title: '' }), jpeg()).expect(400);
    await multipart(admin().post(BASE), valid({ slug: 'taken' }), null).expect(201);
    await multipart(admin().post(BASE), valid({ slug: 'taken' }), jpeg()).expect(409);
    assert.deepEqual(fake.uploads, []);
  });
});

describe('admin services: upload validation', () => {
  it('rejects a file whose real content is not an image (fake .jpg)', async () => {
    const res = await multipart(admin().post(BASE), valid(), [Buffer.from('not really an image'), { filename: 'x.jpg', contentType: 'image/jpeg' }]).expect(400);
    assert.match(res.body.details.files, /not a valid JPEG, PNG or WebP image/);
    assert.deepEqual(fake.uploads, []);
  });

  it('rejects GIF/SVG, a PNG declared as JPEG, and files over 5 MB', async () => {
    await multipart(admin().post(BASE), valid(), [Buffer.from('GIF89a'), { filename: 'a.gif', contentType: 'image/gif' }]).expect(400);
    await multipart(admin().post(BASE), valid(), [Buffer.from('<svg/>'), { filename: 'a.svg', contentType: 'image/svg+xml' }]).expect(400);
    await multipart(admin().post(BASE), valid(), [PNG, { filename: 'a.jpg', contentType: 'image/jpeg' }]).expect(400);
    const big = Buffer.concat([JPEG, Buffer.alloc(5 * 1024 * 1024)]);
    await multipart(admin().post(BASE), valid(), [big, { filename: 'big.jpg', contentType: 'image/jpeg' }]).expect(413);
    assert.deepEqual(fake.uploads, []);
    assert.equal(await Service.countDocuments(), 0);
  });

  it('accepts PNG; only one image, only in the "image" field', async () => {
    await multipart(admin().post(BASE), valid(), [PNG, { filename: 'a.png', contentType: 'image/png' }]).expect(201);
    const two = admin().post(BASE).field('data', JSON.stringify(valid())).attach('image', ...jpeg()).attach('image', ...jpeg('b.jpg'));
    await two.expect(400);
    await admin().post(BASE).field('data', JSON.stringify(valid())).attach('photo', ...jpeg()).expect(400);
    assert.equal(fake.uploads.length, 1);
  });

  it('rejects malformed JSON in the data field', async () => {
    await admin().post(BASE).field('data', '{"title":').attach('image', ...jpeg()).expect(400);
    assert.deepEqual(fake.uploads, []);
  });

  it('Cloudinary upload failure: 502, nothing saved', async () => {
    fake.failUpload = true;
    await multipart(admin().post(BASE), valid(), jpeg()).expect(502);
    assert.equal(await Service.countDocuments(), 0);
  });
});

describe('admin services: read, update, image replacement and removal', () => {
  it('gets one service; 404 for a missing id; 400 for an invalid id', async () => {
    const s = await create();
    assert.equal((await admin().get(`${BASE}/${s.id}`).expect(200)).body.data.service.title, 'Modular Kitchens');
    assert.equal((await admin().get(`${BASE}/${MISSING_ID}`).expect(404)).body.message, 'Service not found.');
    const bad = await admin().get(`${BASE}/not-an-id`).expect(400);
    assert.ok(bad.body.details['params.id']);
  });

  it('updates only the fields sent (JSON); the image is untouched', async () => {
    const s = await create({ category: 'Residential', features: ['A'] }, jpeg());
    fake.reset();
    const res = await admin().patch(`${BASE}/${s.id}`).send({ shortDescription: 'Updated summary text.', features: [] }).expect(200);
    const u = res.body.data.service;
    assert.equal(res.body.message, 'Service saved.');
    assert.deepEqual([u.shortDescription, u.features, u.category, u.coverImage.publicId], ['Updated summary text.', [], 'Residential', s.coverImage.publicId]);
    assert.deepEqual([fake.uploads, fake.destroyed], [[], []]);
  });

  it('changes the slug; a slug used by another service is a 409; empty updates are rejected', async () => {
    const a = await create({ slug: 'a-service' });
    await create({ slug: 'b-service' });
    assert.equal((await admin().patch(`${BASE}/${a.id}`).send({ slug: 'c-service' }).expect(200)).body.data.service.slug, 'c-service');
    const res = await admin().patch(`${BASE}/${a.id}`).send({ slug: 'b-service' }).expect(409);
    assert.ok(res.body.details.slug);
    await admin().patch(`${BASE}/${a.id}`).send({ slug: 'c-service' }).expect(200); // its own slug is fine
    await admin().patch(`${BASE}/${a.id}`).send({}).expect(400);
    await admin().patch(`${BASE}/${a.id}`).send({ title: '' }).expect(400);
    await admin().patch(`${BASE}/${MISSING_ID}`).send({ title: 'x' }).expect(404);
  });

  it('updates only the alt text of an existing image', async () => {
    const s = await create({}, jpeg());
    const res = await admin().patch(`${BASE}/${s.id}`).send({ coverImageAlt: 'New alt' }).expect(200);
    assert.equal(res.body.data.service.coverImage.alt, 'New alt');
  });

  it('replacing the image uploads the new one, saves, THEN deletes only the old one', async () => {
    const s = await create({ coverImageAlt: 'Old alt' }, jpeg());
    const oldId = s.coverImage.publicId;
    fake.reset();
    const res = await multipart(admin().patch(`${BASE}/${s.id}`), {}, jpeg('new.jpg')).expect(200);
    const u = res.body.data.service;
    assert.notEqual(u.coverImage.publicId, oldId);
    assert.ok(u.coverImage.publicId.startsWith(`${SERVICES}/`));
    assert.equal(u.coverImage.alt, 'Old alt', 'alt text is kept when only the file changes');
    assert.deepEqual(fake.destroyed, [oldId]);
  });

  it('removing the image deletes it after saving; image + remove together is rejected', async () => {
    const s = await create({}, jpeg());
    const oldId = s.coverImage.publicId;
    fake.reset();
    await multipart(admin().patch(`${BASE}/${s.id}`), { removeCoverImage: true }, jpeg()).expect(400);
    assert.deepEqual([fake.uploads, fake.destroyed], [[], []]);
    const res = await admin().patch(`${BASE}/${s.id}`).send({ removeCoverImage: true }).expect(200);
    assert.equal(res.body.data.service.coverImage, null);
    assert.deepEqual(fake.destroyed, [oldId]);
  });

  it('image replacement with a concurrent edit: 409, new upload removed, old image kept', async () => {
    const s = await create({}, jpeg());
    const oldId = s.coverImage.publicId;
    fake.reset();
    fake.onUpload = async () => {
      await Service.updateOne({ _id: s.id }, { $set: { title: 'Changed meanwhile' }, $inc: { __v: 1 } });
    };
    await multipart(admin().patch(`${BASE}/${s.id}`), { title: 'Mine' }, jpeg()).expect(409);
    assert.equal(fake.uploads.length, 1);
    assert.deepEqual(fake.destroyed, [fake.uploads[0]], 'only the new, unsaved upload is removed');
    const now = await Service.findById(s.id).lean();
    assert.deepEqual([now.title, now.coverImage.publicId], ['Changed meanwhile', oldId]);
  });

  it('replacement upload failure: 502, service unchanged, nothing deleted', async () => {
    const s = await create({}, jpeg());
    fake.reset();
    fake.failUpload = true;
    await multipart(admin().patch(`${BASE}/${s.id}`), { title: 'New title' }, jpeg()).expect(502);
    const now = await Service.findById(s.id).lean();
    assert.deepEqual([now.title, now.coverImage.publicId], ['Modular Kitchens', s.coverImage.publicId]);
    assert.deepEqual(fake.destroyed, []);
  });

  it('old-image deletion failure after a successful save: 200 with a warning', async () => {
    const s = await create({}, jpeg());
    fake.reset();
    fake.failDestroy = true;
    const res = await multipart(admin().patch(`${BASE}/${s.id}`), {}, jpeg()).expect(200);
    assert.match(res.body.warnings[0], /could not be removed/);
  });
});

describe('admin services: status, featured, order, delete', () => {
  it('publishes and unpublishes; publishedAt is kept', async () => {
    const s = await create();
    const pub = await admin().patch(`${BASE}/${s.id}/status`).send({ status: 'published' }).expect(200);
    assert.equal(pub.body.message, 'Service published.');
    const first = pub.body.data.service.publishedAt;
    assert.ok(first);
    const draft = await admin().patch(`${BASE}/${s.id}/status`).send({ status: 'draft' }).expect(200);
    assert.equal(draft.body.message, 'Service moved to drafts.');
    const again = await admin().patch(`${BASE}/${s.id}/status`).send({ status: 'published' }).expect(200);
    assert.equal(again.body.data.service.publishedAt, first);
    await admin().patch(`${BASE}/${s.id}/status`).send({ status: 'live' }).expect(400);
    await admin().patch(`${BASE}/${s.id}/status`).send({ status: 'draft', featured: true }).expect(400);
    await admin().patch(`${BASE}/${MISSING_ID}/status`).send({ status: 'draft' }).expect(404);
  });

  it('toggles featured and sets display order, with validation', async () => {
    const s = await create();
    assert.equal((await admin().patch(`${BASE}/${s.id}/featured`).send({ featured: true }).expect(200)).body.message, 'Service marked as featured.');
    assert.equal((await admin().patch(`${BASE}/${s.id}/featured`).send({ featured: false }).expect(200)).body.message, 'Service removed from featured.');
    await admin().patch(`${BASE}/${s.id}/featured`).send({ featured: 'true' }).expect(400);
    assert.equal((await admin().patch(`${BASE}/${s.id}/order`).send({ displayOrder: 40 }).expect(200)).body.data.service.displayOrder, 40);
    for (const displayOrder of [-1, 2.5, 10000, '3']) await admin().patch(`${BASE}/${s.id}/order`).send({ displayOrder }).expect(400);
    await admin().patch(`${BASE}/${MISSING_ID}/featured`).send({ featured: true }).expect(404);
    await admin().patch(`${BASE}/${MISSING_ID}/order`).send({ displayOrder: 1 }).expect(404);
  });

  it('deletes the record, then its image; missing records are 404', async () => {
    const s = await create({}, jpeg());
    fake.reset();
    const res = await admin().delete(`${BASE}/${s.id}`).expect(200);
    assert.equal(res.body.message, 'Service deleted.');
    assert.deepEqual(fake.destroyed, [s.coverImage.publicId]);
    assert.equal(await Service.countDocuments(), 0);
    await admin().delete(`${BASE}/${s.id}`).expect(404);
    await admin().delete(`${BASE}/nope`).expect(400);
  });

  it('deleting a service without an image calls no deletion at all', async () => {
    const s = await create();
    await admin().delete(`${BASE}/${s.id}`).expect(200);
    assert.deepEqual(fake.destroyed, []);
  });
});

describe('service image deletion safeguards', () => {
  it('never deletes assets outside modern-interia/services/', async () => {
    const result = await deleteUnusedServiceImages([`${PROJECTS}/p1`, `${GALLERY}/g1`, 'modern-interia/servicesX/y', 'other/z', `${SERVICES}/s1`]);
    assert.deepEqual(fake.destroyed, [`${SERVICES}/s1`]);
    assert.deepEqual(result.skipped, [`${PROJECTS}/p1`, `${GALLERY}/g1`, 'modern-interia/servicesX/y', 'other/z']);
  });

  it('never deletes a service image still used by another service', async () => {
    const shared = `${SERVICES}/shared`;
    const one = await Service.create(valid({ slug: 'one', coverImage: stored(shared) }));
    await Service.create(valid({ slug: 'two', coverImage: stored(shared) }));
    await admin().delete(`${BASE}/${one.id}`).expect(200);
    assert.deepEqual(fake.destroyed, [], 'still used by "two"');
  });

  it('a service record pointing at a project or gallery asset never deletes it', async () => {
    const s = await Service.create(valid({ slug: 'odd', coverImage: stored(`${GALLERY}/g-asset`) }));
    await admin().patch(`${BASE}/${s.id}`).send({ removeCoverImage: true }).expect(200);
    const t = await Service.create(valid({ slug: 'odd2', coverImage: stored(`${PROJECTS}/p-asset`) }));
    await admin().delete(`${BASE}/${t.id}`).expect(200);
    assert.deepEqual(fake.destroyed, []);
  });

  it('services, gallery and projects use three different folders', async () => {
    const { CLOUDINARY_FOLDERS } = await import('../src/config/cloudinary.js');
    assert.deepEqual([CLOUDINARY_FOLDERS.services, CLOUDINARY_FOLDERS.gallery, CLOUDINARY_FOLDERS.projects], [SERVICES, GALLERY, PROJECTS]);
  });
});

describe('admin services: listing', () => {
  async function seed() {
    await Service.create(valid({ slug: 'kitchens', title: 'Modular Kitchens', status: 'published', featured: true, displayOrder: 20 }));
    await Service.create(valid({ slug: 'ceilings', title: 'False Ceilings', shortDescription: 'Ceiling designs.', description: 'Gypsum (POP) designs', status: 'published', displayOrder: 10 }));
    await Service.create(valid({ slug: 'windows', title: 'aluminium Windows', shortDescription: 'Slim frames', displayOrder: 10 }));
    for (let i = 0; i < 12; i += 1) await Service.create(valid({ slug: `draft-${i}`, title: `Draft ${String(i).padStart(2, '0')}`, shortDescription: 'A draft service.', displayOrder: 100 + i }));
  }

  it('paginates (display order, then title) and validates paging values', async () => {
    await seed();
    const p1 = await admin().get(`${BASE}?limit=10`).expect(200);
    assert.deepEqual(p1.body.data.pagination, { page: 1, limit: 10, total: 15, totalPages: 2 });
    assert.deepEqual(p1.body.data.items.slice(0, 3).map((s) => s.slug), ['windows', 'ceilings', 'kitchens']);
    assert.equal(p1.body.data.items[0].description, undefined, 'list rows omit the long description');
    const p2 = await admin().get(`${BASE}?limit=10&page=2`).expect(200);
    assert.equal(p2.body.data.items.length, 5);
    await admin().get(`${BASE}?limit=51`).expect(400);
  });

  it('filters by status and featured; searches title and descriptions (case-insensitive, regex-safe)', async () => {
    await seed();
    const total = async (q) => (await admin().get(`${BASE}?${q}`).expect(200)).body.data.pagination.total;
    assert.equal(await total('status=published'), 2);
    assert.equal(await total('status=draft'), 13);
    assert.equal(await total('featured=true'), 1);
    assert.equal(await total('featured=false'), 14);
    assert.equal(await total('search=KITCHEN'), 1);
    assert.equal(await total('search=slim'), 1);
    assert.equal(await total(`search=${encodeURIComponent('(POP)')}`), 1);
    assert.equal(await total(`search=${encodeURIComponent('.*')}`), 0);
  });

  it('rejects invalid or injected query parameters', async () => {
    for (const q of ['status=archived', 'featured=yes', 'sort=password', 'search[$ne]=x', 'status[$ne]=draft', 'unknown=1', `search=${'x'.repeat(101)}`]) {
      assert.equal((await admin().get(`${BASE}?${q}`)).status, 400, q);
    }
  });
});

describe('public services API', () => {
  it('returns published services only, by display order then title, without internal fields', async () => {
    await Service.create(valid({ slug: 'secret', title: 'Secret Draft' }));
    await Service.create(valid({ slug: 'b', title: 'beta Service', status: 'published', displayOrder: 5 }));
    await Service.create(valid({ slug: 'a', title: 'Alpha Service', status: 'published', displayOrder: 5, coverImage: { ...stored(`${SERVICES}/a`), alt: 'Alpha photo' } }));
    await Service.create(valid({ slug: 'z', title: 'Zeta', status: 'published', displayOrder: 1, features: ['One'] }));
    const res = await request(app).get('/api/services').expect(200);
    const { items } = res.body.data;
    assert.deepEqual(items.map((s) => s.slug), ['z', 'a', 'b']);
    assert.deepEqual(Object.keys(items[0]).sort(), ['category', 'description', 'featured', 'features', 'id', 'image', 'shortDescription', 'slug', 'title']);
    assert.deepEqual(items[1].image, { url: `https://res.cloudinary.com/demo/image/upload/v1/${SERVICES}/a.jpg`, alt: 'Alpha photo', width: 100, height: 100 });
    assert.equal(items[0].image, null);
    const raw = JSON.stringify(res.body);
    for (const forbidden of ['status', 'publicId', 'displayOrder', 'publishedAt', 'createdAt', 'updatedAt', '__v', 'Secret Draft']) {
      assert.ok(!raw.includes(forbidden), `public response must not include ${forbidden}`);
    }
  });

  it('filters featured and cannot be tricked into returning drafts', async () => {
    await Service.create(valid({ slug: 'draft-featured', featured: true }));
    await Service.create(valid({ slug: 'live-featured', featured: true, status: 'published' }));
    await Service.create(valid({ slug: 'live', status: 'published' }));
    const featured = (await request(app).get('/api/services?featured=true').expect(200)).body.data.items;
    assert.deepEqual(featured.map((s) => s.slug), ['live-featured']);
    for (const q of ['status=draft', 'status[$ne]=published', 'featured[$ne]=x', 'page=2', 'includeDrafts=true']) {
      await request(app).get(`/api/services?${q}`).expect(400);
    }
  });

  it('unpublishing removes a service from the public API immediately', async () => {
    const s = await Service.create(valid({ slug: 'soon-hidden', status: 'published' }));
    assert.equal((await request(app).get('/api/services').expect(200)).body.data.items.length, 1);
    await admin().patch(`${BASE}/${s.id}/status`).send({ status: 'draft' }).expect(200);
    assert.equal((await request(app).get('/api/services').expect(200)).body.data.items.length, 0);
  });
});

describe('initial services seed', () => {
  it('creates the nine services as drafts, in website order, with the original text', async () => {
    const { created, skipped } = await seedInitialServices();
    assert.equal(created.length, 9);
    assert.deepEqual(skipped, []);
    const all = await Service.find().sort({ displayOrder: 1 }).lean();
    assert.deepEqual(all.map((s) => s.slug), INITIAL_SERVICES.map((s) => s.slug));
    assert.ok(all.every((s) => s.status === 'draft' && s.publishedAt === null && s.coverImage === null && !s.featured));
    assert.ok(all.every((s) => s.createdAt instanceof Date && s.updatedAt instanceof Date));
    const kitchen = all.find((s) => s.slug === 'modular-kitchens');
    assert.equal(kitchen.title, 'Modular Kitchens');
    assert.equal(kitchen.category, 'Residential');
    assert.equal(kitchen.features.length, 4);
    // Sliding and aluminium windows stay separate services.
    assert.ok(all.some((s) => s.slug === 'sliding-windows') && all.some((s) => s.slug === 'aluminium-windows'));
    assert.equal((await request(app).get('/api/services').expect(200)).body.data.items.length, 0, 'drafts are not public');
  });

  it('is idempotent and never overwrites services edited by the admin', async () => {
    await seedInitialServices();
    await Service.updateOne({ slug: 'false-ceilings' }, { $set: { title: 'Ceilings (edited)', status: 'published' } });
    await Service.deleteOne({ slug: 'civil-renovation' });
    const again = await seedInitialServices({ publish: true });
    assert.deepEqual(again.created, ['civil-renovation'], 'only the missing one is created');
    assert.equal(again.skipped.length, 8);
    assert.equal(await Service.countDocuments(), 9);
    const edited = await Service.findOne({ slug: 'false-ceilings' }).lean();
    assert.deepEqual([edited.title, edited.status], ['Ceilings (edited)', 'published']);
    const third = await seedInitialServices();
    assert.deepEqual([third.created.length, third.skipped.length], [0, 9]);
  });

  it('--publish creates published services (explicit approval)', async () => {
    const { created } = await seedInitialServices({ publish: true });
    assert.equal(created.length, 9);
    assert.equal((await request(app).get('/api/services').expect(200)).body.data.items.length, 9);
  });

  it('the npm script runs end to end, twice, without duplicates or printing the database URI', async () => {
    const run = (args = []) =>
      spawnSync(process.execPath, ['src/scripts/seedServices.js', ...args], {
        cwd: serverRoot,
        env: { ...process.env, NODE_ENV: 'development', MONGODB_URI: uri },
        encoding: 'utf8',
      });
    const first = run();
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /Created 9 service\(s\) as drafts/);
    const second = run(['--publish']);
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /Created 0 service\(s\) as published\./);
    assert.match(second.stdout, /Left unchanged 9 existing service\(s\)/);
    assert.equal(await Service.countDocuments(), 9);
    assert.equal(await Service.countDocuments({ status: 'draft' }), 9, 'existing drafts were not published by the second run');
    assert.ok(!`${first.stdout}${first.stderr}`.includes(uri), 'database URI must not be printed');
  });

  it('refuses to run without MONGODB_URI', () => {
    const result = spawnSync(process.execPath, ['src/scripts/seedServices.js'], {
      cwd: serverRoot,
      env: { ...process.env, NODE_ENV: 'development', MONGODB_URI: '' },
      encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /MONGODB_URI is not set/);
  });
});

describe('overview and shared config', () => {
  it('overview reports real service counts', async () => {
    await Service.create(valid({ slug: 'p1', status: 'published' }));
    await Service.create(valid({ slug: 'd1' }));
    await Service.create(valid({ slug: 'd2' }));
    const res = await admin().get('/api/admin/overview').expect(200);
    const module = res.body.data.modules.find((m) => m.key === 'services');
    assert.deepEqual(module, { key: 'services', label: 'Services', available: true, count: 3, published: 1, drafts: 2 });
  });

  it('server and client service limits match', async () => {
    const { SERVICE_LIMITS, SERVICE_STATUSES } = await import('../src/constants/services.js');
    const client = await import(new URL('../../client/src/config/services.js', import.meta.url));
    assert.deepEqual(client.SERVICE_LIMITS, { ...SERVICE_LIMITS });
    assert.deepEqual(client.SERVICE_STATUSES, [...SERVICE_STATUSES]);
  });
});
