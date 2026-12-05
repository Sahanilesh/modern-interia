import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Phase 3C: gallery API (admin + public) and gallery image handling.
 *
 * Cloudinary is NEVER called: imageStorage.upload/destroy are replaced with an
 * in-memory fake that records every call, so the tests can prove exactly which
 * images were uploaded and deleted (or not) in each scenario.
 */
let mongo;
let app;
let db;
let GalleryItem;
let Project;
let cookie;
let deleteUnusedGalleryImages;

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
  ({ mongo } = await startTestEnv());
  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { Admin } = await import('../src/models/Admin.js');
  ({ GalleryItem } = await import('../src/models/GalleryItem.js'));
  ({ Project } = await import('../src/models/Project.js'));
  ({ deleteUnusedGalleryImages } = await import('../src/services/galleryService.js'));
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
  await Promise.all([Admin.init(), GalleryItem.init(), Project.init()]);
  await Admin.create({ email: TEST_ADMIN.email, passwordHash: await hashPassword(TEST_ADMIN.password) });
  app = createApp();

  const login = await request(app).post('/api/auth/login').send(TEST_ADMIN).expect(200);
  cookie = login.headers['set-cookie'].find((c) => c.startsWith('mi_admin_token=')).split(';')[0];
});

after(async () => {
  await db?.disconnectDB();
  await mongo?.stop();
});

beforeEach(() => fake.reset());

/* ---------- helpers ---------- */
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const jpeg = (name = 'photo.jpg') => [JPEG, { filename: name, contentType: 'image/jpeg' }];

const admin = () => ({
  get: (url) => request(app).get(url).set('Cookie', cookie),
  post: (url) => request(app).post(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  patch: (url) => request(app).patch(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  put: (url) => request(app).put(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  delete: (url) => request(app).delete(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
});

const baseItem = (overrides = {}) => ({ title: 'Warm living room', category: 'living', alt: 'Living room with a timber wall', ...overrides });

function multipart(req, data, file) {
  req.field('data', JSON.stringify(data));
  if (file) req.attach('image', ...file);
  return req;
}

async function createItem(overrides = {}) {
  const res = await multipart(admin().post('/api/admin/gallery'), baseItem(overrides), jpeg()).expect(201);
  return res.body.data.item;
}

/* ================================================================== */

describe('gallery model validation', () => {
  it('requires title, a valid category and an image', async () => {
    const err = await new GalleryItem({ category: 'garden' }).validate().catch((e) => e);
    assert.ok(err.errors.title);
    assert.ok(err.errors.category);
    assert.ok(err.errors.image);
  });

  it('refuses to publish without alt text', async () => {
    const item = new GalleryItem({
      title: 'x',
      category: 'kitchen',
      status: 'published',
      image: { secureUrl: 'https://res.cloudinary.com/demo/image/upload/v1/a.jpg', publicId: `${GALLERY}/a` },
    });
    const err = await item.validate().catch((e) => e);
    assert.match(err.errors.alt.message, /alt text/i);
  });

  it('rejects non-Cloudinary image URLs', async () => {
    const item = new GalleryItem({ title: 'x', category: 'kitchen', image: { secureUrl: 'https://evil.example/a.jpg', publicId: 'x' } });
    const err = await item.validate().catch((e) => e);
    assert.ok(err.errors['image.secureUrl']);
  });

  it('a Cloudinary asset can belong to only one gallery item (unique index)', async () => {
    const image = { secureUrl: 'https://res.cloudinary.com/demo/image/upload/v1/dup.jpg', publicId: `${GALLERY}/dup` };
    await GalleryItem.create({ title: 'One', category: 'kitchen', image });
    await assert.rejects(GalleryItem.create({ title: 'Two', category: 'kitchen', image }), (e) => e.code === 11000);
    await GalleryItem.deleteMany({ 'image.publicId': `${GALLERY}/dup` });
  });
});

describe('admin gallery: authentication', () => {
  it('rejects every admin endpoint without a session, before any upload happens', async () => {
    const id = '507f1f77bcf86cd799439011';
    await request(app).get('/api/admin/gallery').expect(401);
    await request(app).get(`/api/admin/gallery/${id}`).expect(401);
    await multipart(request(app).post('/api/admin/gallery').set('Origin', TEST_CLIENT_URL), baseItem(), jpeg()).expect(401);
    await request(app).patch(`/api/admin/gallery/${id}`).set('Origin', TEST_CLIENT_URL).send({ title: 'x' }).expect(401);
    await request(app).put(`/api/admin/gallery/${id}`).set('Origin', TEST_CLIENT_URL).send({ title: 'x' }).expect(401);
    await request(app).delete(`/api/admin/gallery/${id}`).set('Origin', TEST_CLIENT_URL).expect(401);
    await request(app).patch(`/api/admin/gallery/${id}/status`).set('Origin', TEST_CLIENT_URL).send({ status: 'published' }).expect(401);
    await request(app).patch(`/api/admin/gallery/${id}/order`).set('Origin', TEST_CLIENT_URL).send({ displayOrder: 1 }).expect(401);
    assert.deepEqual(fake.uploads, []);
    assert.deepEqual(fake.destroyed, []);
  });

  it('rejects cross-site writes even with a valid session', async () => {
    await multipart(admin().post('/api/admin/gallery').set('Origin', 'https://evil.example'), baseItem(), jpeg()).expect(403);
    assert.deepEqual(fake.uploads, []);
  });
});

describe('admin gallery: create', () => {
  it('creates a draft item, uploading the image into the GALLERY folder', async () => {
    const item = await createItem({ description: 'Line one\n\nLine two', location: 'Bandra, Mumbai' });
    assert.equal(item.status, 'draft');
    assert.equal(item.publishedAt, null);
    assert.equal(fake.uploads.length, 1);
    assert.ok(fake.uploads[0].startsWith(`${GALLERY}/`), fake.uploads[0]);
    assert.equal(item.image.publicId, fake.uploads[0]);
    assert.equal(item.description, 'Line one\n\nLine two');
    assert.equal(item.location, 'Bandra, Mumbai');
  });

  it('creates a published item (publishedAt set) and accepts PNG', async () => {
    const res = await multipart(admin().post('/api/admin/gallery'), baseItem({ status: 'published' }), [
      PNG,
      { filename: 'a.png', contentType: 'image/png' },
    ]).expect(201);
    assert.equal(res.body.data.item.status, 'published');
    assert.ok(res.body.data.item.publishedAt);
  });

  it('requires an image file; nothing is uploaded', async () => {
    const res = await admin().post('/api/admin/gallery').send(baseItem()).expect(400);
    assert.match(res.body.details.image, /image/i);
    assert.deepEqual(fake.uploads, []);
  });

  it('validates fields BEFORE uploading (invalid form never reaches Cloudinary)', async () => {
    const res = await multipart(admin().post('/api/admin/gallery'), { title: '', category: 'garden' }, jpeg()).expect(400);
    assert.ok(res.body.details.title);
    assert.ok(res.body.details.category);
    assert.deepEqual(fake.uploads, []);
  });

  it('cannot publish without alt text; nothing is uploaded', async () => {
    const res = await multipart(admin().post('/api/admin/gallery'), baseItem({ alt: '', status: 'published' }), jpeg()).expect(400);
    assert.equal(res.body.message, 'Add alt text before publishing this image.');
    assert.deepEqual(fake.uploads, []);
  });

  it('prevents mass assignment: unknown fields, image URLs and operators are rejected', async () => {
    for (const extra of [
      { image: { secureUrl: 'https://res.cloudinary.com/demo/image/upload/v1/x.jpg', publicId: `${PROJECTS}/x` } },
      { publishedAt: '2020-01-01' },
      { _id: '507f1f77bcf86cd799439011' },
      { status: { $ne: 'draft' } },
      { category: { $gt: '' } },
    ]) {
      await multipart(admin().post('/api/admin/gallery'), baseItem(extra), jpeg()).expect(400);
    }
    assert.deepEqual(fake.uploads, []);
  });

  it('strips HTML/control characters from text', async () => {
    const item = await createItem({ title: '<b>Bold</b> kitchen\u0007', alt: 'Kitchen <script>x</script>photo' });
    assert.equal(item.title, 'Bold kitchen');
    assert.equal(item.alt, 'Kitchen xphoto');
  });
});

describe('admin gallery: upload validation', () => {
  it('rejects a file whose real content is not an image (fake .jpg)', async () => {
    const res = await multipart(admin().post('/api/admin/gallery'), baseItem(), [
      Buffer.from('<html>not an image</html>'),
      { filename: 'evil.jpg', contentType: 'image/jpeg' },
    ]).expect(400);
    assert.match(res.body.details.files, /not a valid JPEG, PNG or WebP/);
    assert.deepEqual(fake.uploads, []);
  });

  it('rejects declared types other than JPEG/PNG/WebP (e.g. GIF, SVG)', async () => {
    for (const [name, type] of [['a.gif', 'image/gif'], ['a.svg', 'image/svg+xml']]) {
      await multipart(admin().post('/api/admin/gallery'), baseItem(), [JPEG, { filename: name, contentType: type }]).expect(400);
    }
    assert.deepEqual(fake.uploads, []);
  });

  it('rejects a PNG declared as JPEG (content must match the declared type)', async () => {
    await multipart(admin().post('/api/admin/gallery'), baseItem(), [PNG, { filename: 'a.jpg', contentType: 'image/jpeg' }]).expect(400);
  });

  it('rejects files over 5 MB with 413', async () => {
    const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(5 * 1024 * 1024 + 10)]);
    const res = await multipart(admin().post('/api/admin/gallery'), baseItem(), [big, { filename: 'big.jpg', contentType: 'image/jpeg' }]).expect(413);
    assert.match(res.body.message, /5 MB/);
    assert.deepEqual(fake.uploads, []);
  });

  it('accepts only one image per item, and only in the "image" field', async () => {
    const req = admin().post('/api/admin/gallery').field('data', JSON.stringify(baseItem()));
    req.attach('image', ...jpeg('a.jpg')).attach('image', ...jpeg('b.jpg'));
    await req.expect(400);
    await admin().post('/api/admin/gallery').field('data', JSON.stringify(baseItem())).attach('coverImage', ...jpeg()).expect(400);
    assert.deepEqual(fake.uploads, []);
  });

  it('rejects malformed JSON in the data field', async () => {
    const res = await admin().post('/api/admin/gallery').field('data', '{oops').attach('image', ...jpeg()).expect(400);
    assert.equal(res.body.message, 'Malformed gallery data.');
  });

  it('Cloudinary upload failure: 502, nothing saved', async () => {
    const before = await GalleryItem.countDocuments();
    fake.failUpload = true;
    const res = await multipart(admin().post('/api/admin/gallery'), baseItem(), jpeg()).expect(502);
    assert.match(res.body.message, /Nothing was saved/);
    assert.equal(await GalleryItem.countDocuments(), before);
  });
});

describe('admin gallery: read, update, publish, order', () => {
  it('gets one item; 404 for unknown id; 400 for invalid id', async () => {
    const item = await createItem();
    const res = await admin().get(`/api/admin/gallery/${item.id}`).expect(200);
    assert.equal(res.body.data.item.id, item.id);
    assert.equal(res.body.data.item.__v, undefined);
    await admin().get('/api/admin/gallery/507f1f77bcf86cd799439011').expect(404);
    await admin().get('/api/admin/gallery/not-an-id').expect(400);
  });

  it('updates text fields with JSON (PATCH) and with the PUT alias; image untouched', async () => {
    const item = await createItem();
    fake.reset();
    let res = await admin().patch(`/api/admin/gallery/${item.id}`).send({ title: 'Renamed', displayOrder: 3 }).expect(200);
    assert.equal(res.body.data.item.title, 'Renamed');
    assert.equal(res.body.data.item.displayOrder, 3);
    assert.equal(res.body.data.item.category, 'living');
    res = await admin().put(`/api/admin/gallery/${item.id}`).send({ location: 'Powai' }).expect(200);
    assert.equal(res.body.data.item.location, 'Powai');
    assert.equal(res.body.data.item.image.publicId, item.image.publicId);
    assert.deepEqual(fake.uploads, []);
    assert.deepEqual(fake.destroyed, []);
  });

  it('replacing the image uploads the new one, saves, THEN deletes only the old one', async () => {
    const item = await createItem();
    fake.reset();
    const res = await multipart(admin().patch(`/api/admin/gallery/${item.id}`), { alt: 'New photo' }, jpeg('new.jpg')).expect(200);
    const saved = res.body.data.item;
    assert.equal(fake.uploads.length, 1);
    assert.equal(saved.image.publicId, fake.uploads[0]);
    assert.deepEqual(fake.destroyed, [item.image.publicId]);
    assert.equal(res.body.warnings, undefined);
  });

  it('image replacement with a concurrent edit: 409, new upload removed, old image kept', async () => {
    const item = await createItem();
    fake.reset();
    fake.onUpload = async () => {
      await GalleryItem.updateOne({ _id: item.id }, { $set: { title: 'Changed elsewhere' }, $inc: { __v: 1 } });
    };
    const res = await multipart(admin().patch(`/api/admin/gallery/${item.id}`), { title: 'Mine' }, jpeg()).expect(409);
    assert.match(res.body.message, /changed elsewhere/);
    assert.equal(fake.uploads.length, 1);
    assert.deepEqual(fake.destroyed, fake.uploads, 'only the NEW upload is rolled back');
    const stored = await GalleryItem.findById(item.id).lean();
    assert.equal(stored.image.publicId, item.image.publicId);
    assert.equal(stored.title, 'Changed elsewhere');
  });

  it('replacement upload failure: 502, item unchanged, nothing deleted', async () => {
    const item = await createItem();
    fake.reset();
    fake.failUpload = true;
    await multipart(admin().patch(`/api/admin/gallery/${item.id}`), { title: 'Mine' }, jpeg()).expect(502);
    const stored = await GalleryItem.findById(item.id).lean();
    assert.equal(stored.title, item.title);
    assert.equal(stored.image.publicId, item.image.publicId);
    assert.deepEqual(fake.destroyed, []);
  });

  it('old-image deletion failure after a successful save: 200 with a warning', async () => {
    const item = await createItem();
    fake.reset();
    fake.failDestroy = true;
    const res = await multipart(admin().patch(`/api/admin/gallery/${item.id}`), {}, jpeg()).expect(200);
    assert.equal(res.body.warnings.length, 1);
    assert.match(res.body.warnings[0], /could not be removed/);
    assert.equal(res.body.data.item.image.publicId, fake.uploads[0]);
  });

  it('invalid update is rejected before uploading', async () => {
    const item = await createItem();
    fake.reset();
    await multipart(admin().patch(`/api/admin/gallery/${item.id}`), { category: 'garden' }, jpeg()).expect(400);
    await multipart(admin().patch(`/api/admin/gallery/${item.id}`), { alt: '', status: 'published' }, jpeg()).expect(400);
    assert.deepEqual(fake.uploads, []);
  });

  it('publish / unpublish; publishing without alt text explains why', async () => {
    const item = await createItem();
    let res = await admin().patch(`/api/admin/gallery/${item.id}/status`).send({ status: 'published' }).expect(200);
    assert.equal(res.body.data.item.status, 'published');
    assert.ok(res.body.data.item.publishedAt);
    res = await admin().patch(`/api/admin/gallery/${item.id}/status`).send({ status: 'draft' }).expect(200);
    assert.equal(res.body.message, 'Image moved to drafts.');

    const noAlt = await createItem({ alt: '' });
    res = await admin().patch(`/api/admin/gallery/${noAlt.id}/status`).send({ status: 'published' }).expect(400);
    assert.equal(res.body.message, 'Add alt text before publishing this image.');
    await admin().patch(`/api/admin/gallery/${noAlt.id}/status`).send({ status: 'live' }).expect(400);
    await admin().patch(`/api/admin/gallery/${noAlt.id}/status`).send({ status: 'draft', title: 'x' }).expect(400);
  });

  it('updates display order with validation', async () => {
    const item = await createItem();
    const res = await admin().patch(`/api/admin/gallery/${item.id}/order`).send({ displayOrder: 7 }).expect(200);
    assert.equal(res.body.data.item.displayOrder, 7);
    await admin().patch(`/api/admin/gallery/${item.id}/order`).send({ displayOrder: -1 }).expect(400);
    await admin().patch(`/api/admin/gallery/${item.id}/order`).send({ displayOrder: 1.5 }).expect(400);
    await admin().patch('/api/admin/gallery/507f1f77bcf86cd799439011/order').send({ displayOrder: 1 }).expect(404);
  });
});

describe('admin gallery: delete', () => {
  it('deletes the record, then its image', async () => {
    const item = await createItem();
    fake.reset();
    const res = await admin().delete(`/api/admin/gallery/${item.id}`).expect(200);
    assert.equal(res.body.warnings, undefined);
    assert.equal(await GalleryItem.findById(item.id), null);
    assert.deepEqual(fake.destroyed, [item.image.publicId]);
    await admin().delete(`/api/admin/gallery/${item.id}`).expect(404);
  });

  it('Cloudinary deletion failure: record still deleted, response carries a warning', async () => {
    const item = await createItem();
    fake.failDestroy = true;
    const res = await admin().delete(`/api/admin/gallery/${item.id}`).expect(200);
    assert.equal(res.body.warnings.length, 1);
    assert.equal(await GalleryItem.findById(item.id), null);
  });
});

describe('gallery deletion safeguards', () => {
  it('never deletes assets outside modern-interia/gallery/', async () => {
    const result = await deleteUnusedGalleryImages([`${PROJECTS}/cover-1`, 'some-other-folder/x', 'modern-interia/gallery-evil/x', `${GALLERY}/gone`]);
    assert.deepEqual(fake.destroyed, [`${GALLERY}/gone`]);
    assert.deepEqual(result.skipped.sort(), [`${PROJECTS}/cover-1`, 'modern-interia/gallery-evil/x', 'some-other-folder/x'].sort());
  });

  it('never deletes a gallery image still used by another gallery item', async () => {
    const item = await createItem();
    fake.reset();
    await deleteUnusedGalleryImages([item.image.publicId]);
    assert.deepEqual(fake.destroyed, []);
  });

  it('project assets cannot be deleted by gallery operations, even if a record points at one', async () => {
    // A project with real (fake-stored) images.
    const projectImage = { secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${PROJECTS}/p-1.jpg`, publicId: `${PROJECTS}/p-1`, alt: '' };
    const project = await Project.create({
      title: 'Safe Project',
      slug: 'safe-project',
      shortDescription: 'x',
      category: 'kitchen',
      coverImage: projectImage,
    });
    // Simulate a corrupted gallery record that references the project's asset.
    const rogue = await GalleryItem.create({
      title: 'Rogue',
      category: 'kitchen',
      image: { secureUrl: projectImage.secureUrl, publicId: projectImage.publicId },
    });
    // Replace its image, then delete it: the project asset must never be destroyed.
    await multipart(admin().patch(`/api/admin/gallery/${rogue.id}`), {}, jpeg()).expect(200);
    assert.ok(!fake.destroyed.includes(projectImage.publicId));
    await admin().delete(`/api/admin/gallery/${rogue.id}`).expect(200);
    assert.ok(!fake.destroyed.includes(projectImage.publicId));
    assert.ok(await Project.exists({ _id: project._id }));
    await Project.deleteOne({ _id: project._id });
  });

  it('project operations never delete gallery assets', async () => {
    const item = await createItem();
    const { deleteUnusedImages } = await import('../src/services/projectService.js');
    fake.reset();
    await deleteUnusedImages([item.image.publicId]);
    assert.deepEqual(fake.destroyed, []);
  });
});

describe('admin gallery: listing', () => {
  before(async () => {
    await GalleryItem.deleteMany({});
    const img = (n) => ({ secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${GALLERY}/list-${n}.jpg`, publicId: `${GALLERY}/list-${n}` });
    const docs = [];
    for (let n = 1; n <= 15; n += 1) {
      docs.push({
        title: n === 4 ? 'Sunlit Bathroom Retreat' : `Item ${String(n).padStart(2, '0')}`,
        category: n % 3 === 0 ? 'kitchen' : n === 4 ? 'bathroom' : 'living',
        status: n % 5 === 0 ? 'draft' : 'published',
        alt: `Alt ${n}`,
        displayOrder: 20 - n,
        publishedAt: n % 5 === 0 ? null : new Date(2026, 0, n),
        image: img(n),
      });
    }
    await GalleryItem.insertMany(docs);
  });

  it('paginates and reports totals', async () => {
    const res = await admin().get('/api/admin/gallery?limit=6&page=3').expect(200);
    assert.equal(res.body.data.items.length, 3);
    assert.deepEqual(res.body.data.pagination, { page: 3, limit: 6, total: 15, totalPages: 3 });
  });

  it('filters by category, status and search (case-insensitive, regex-safe)', async () => {
    let res = await admin().get('/api/admin/gallery?category=kitchen').expect(200);
    assert.equal(res.body.data.pagination.total, 5);
    res = await admin().get('/api/admin/gallery?status=draft').expect(200);
    assert.equal(res.body.data.pagination.total, 3);
    res = await admin().get('/api/admin/gallery?search=sunlit').expect(200);
    assert.equal(res.body.data.items[0].title, 'Sunlit Bathroom Retreat');
    res = await admin().get('/api/admin/gallery?search=.*').expect(200);
    assert.equal(res.body.data.pagination.total, 0);
  });

  it('rejects invalid or injected query parameters', async () => {
    await admin().get('/api/admin/gallery?category=garden').expect(400);
    await admin().get('/api/admin/gallery?status[$ne]=draft').expect(400);
    await admin().get('/api/admin/gallery?sort=-secret').expect(400);
    await admin().get('/api/admin/gallery?limit=500').expect(400);
    await admin().get('/api/admin/gallery?unknown=1').expect(400);
  });
});

describe('public gallery API', () => {
  it('returns published items only, ordered by displayOrder, without internal fields', async () => {
    const res = await request(app).get('/api/gallery?limit=48').expect(200);
    const { items, pagination } = res.body.data;
    assert.equal(pagination.total, 12);
    assert.ok(items.every((i) => !i.title.match(/^Item (05|10|15)$/)), 'drafts hidden');
    const orders = items.map((i) => Number(i.image.alt.split(' ')[1]));
    assert.deepEqual(orders, [...orders].sort((a, b) => b - a), 'displayOrder ascending = item number descending');
    const first = items[0];
    assert.deepEqual(Object.keys(first).sort(), ['category', 'description', 'id', 'image', 'location', 'title']);
    assert.deepEqual(Object.keys(first.image).sort(), ['alt', 'height', 'url', 'width']);
    const raw = JSON.stringify(res.body);
    for (const internal of ['publicId', 'status', 'displayOrder', '__v', 'secureUrl', 'updatedAt']) {
      assert.ok(!raw.includes(internal), `public response leaks ${internal}`);
    }
  });

  it('filters by category and paginates', async () => {
    let res = await request(app).get('/api/gallery?category=kitchen').expect(200);
    assert.equal(res.body.data.pagination.total, 4); // 3, 6, 9, 12 (15 is a draft)
    assert.ok(res.body.data.items.every((i) => i.category === 'kitchen'));
    res = await request(app).get('/api/gallery?limit=5&page=3').expect(200);
    assert.equal(res.body.data.items.length, 2);
    assert.equal(res.body.data.pagination.totalPages, 3);
  });

  it('cannot be tricked into returning drafts', async () => {
    await request(app).get('/api/gallery?status=draft').expect(400);
    await request(app).get('/api/gallery?status[$ne]=published').expect(400);
    await request(app).get('/api/gallery?category[$ne]=x').expect(400);
    await request(app).get('/api/gallery?search=Item').expect(400);
  });
});

describe('overview and shared config', () => {
  it('overview reports real gallery counts', async () => {
    const res = await admin().get('/api/admin/overview').expect(200);
    const gallery = res.body.data.modules.find((m) => m.key === 'gallery');
    assert.deepEqual(
      { available: gallery.available, count: gallery.count, published: gallery.published, drafts: gallery.drafts },
      { available: true, count: 15, published: 12, drafts: 3 },
    );
  });

  it('server and client gallery categories and limits match', async () => {
    const { GALLERY_CATEGORIES, GALLERY_LIMITS } = await import('../src/constants/galleryCategories.js');
    const client = await import(new URL('../../client/src/config/galleryCategories.js', import.meta.url));
    assert.deepEqual(client.GALLERY_CATEGORY_OPTIONS, GALLERY_CATEGORIES.map((c) => ({ ...c })));
    assert.equal(client.GALLERY_IMAGE_LIMITS.maxFileBytes, GALLERY_LIMITS.maxFileBytes);
  });

  it('gallery and project upload folders are different', async () => {
    const { CLOUDINARY_FOLDERS } = await import('../src/config/cloudinary.js');
    assert.equal(CLOUDINARY_FOLDERS.gallery, GALLERY);
    assert.equal(CLOUDINARY_FOLDERS.projects, PROJECTS);
  });
});
