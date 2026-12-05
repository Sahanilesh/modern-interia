import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Phase 3B: projects API (admin + public) and image handling.
 *
 * Cloudinary is NEVER called: imageStorage.upload/destroy are replaced with an
 * in-memory fake that records every call, so the tests can prove exactly which
 * images were uploaded and deleted (or not) in each scenario.
 */
let mongo;
let app;
let db;
let Project;
let cookie;

const FOLDER = 'modern-interia/projects';
const fake = {
  counter: 0,
  uploads: [],
  destroyed: [],
  failUploadOn: null, // e.g. 2 -> the 2nd upload call fails
  failDestroy: false,
  onUpload: null, // async hook run during an upload (to simulate concurrent edits)
  reset() {
    Object.assign(this, { uploads: [], destroyed: [], failUploadOn: null, failDestroy: false, onUpload: null });
  },
};

before(async () => {
  ({ mongo } = await startTestEnv());
  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { Admin } = await import('../src/models/Admin.js');
  ({ Project } = await import('../src/models/Project.js'));
  const { hashPassword } = await import('../src/services/passwordService.js');
  const { imageStorage } = await import('../src/services/imageStorage.js');

  let calls = 0;
  imageStorage.upload = async (_buffer, { folder }) => {
    calls += 1;
    if (fake.failUploadOn === calls) throw new Error('simulated Cloudinary outage');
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
  fake.resetCalls = () => {
    calls = 0;
  };

  await db.connectDB(process.env.MONGODB_URI);
  await Promise.all([Admin.init(), Project.init()]);
  await Admin.create({ email: TEST_ADMIN.email, passwordHash: await hashPassword(TEST_ADMIN.password) });
  app = createApp();

  const login = await request(app).post('/api/auth/login').send(TEST_ADMIN).expect(200);
  cookie = login.headers['set-cookie'].find((c) => c.startsWith('mi_admin_token=')).split(';')[0];
});

after(async () => {
  await db?.disconnectDB();
  await mongo?.stop();
});

beforeEach(() => {
  fake.reset();
  fake.resetCalls();
});

/* ---------- helpers ---------- */
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(64)]);
const jpeg = (name = 'photo.jpg') => [JPEG, { filename: name, contentType: 'image/jpeg' }];

const admin = () => ({
  get: (url) => request(app).get(url).set('Cookie', cookie),
  post: (url) => request(app).post(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  patch: (url) => request(app).patch(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
  delete: (url) => request(app).delete(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
});

const baseProject = (overrides = {}) => ({
  title: 'Modern Family Kitchen',
  shortDescription: 'A bright modular kitchen for a family home.',
  category: 'kitchen',
  ...overrides,
});

/** Multipart create/update: `files` = { coverImage?: [buf, opts], images?: [[buf, opts], ...] } */
function multipart(req, data, files = {}) {
  req.field('data', JSON.stringify(data));
  if (files.coverImage) req.attach('coverImage', ...files.coverImage);
  for (const image of files.images ?? []) req.attach('images', ...image);
  return req;
}

/** Creates a project with a cover + N images through the API. */
async function createWithImages(overrides = {}, imageCount = 2) {
  const data = baseProject({
    coverImage: { source: 'upload', alt: 'Cover photo' },
    images: Array.from({ length: imageCount }, (_, i) => ({ source: 'upload', fileIndex: i, alt: `Photo ${i + 1}` })),
    ...overrides,
  });
  const res = await multipart(admin().post('/api/admin/projects'), data, {
    coverImage: jpeg('cover.jpg'),
    images: Array.from({ length: imageCount }, (_, i) => jpeg(`image-${i}.jpg`)),
  }).expect(201);
  return res.body.data.project;
}

/* ================================================================== */

describe('admin projects: authentication', () => {
  it('rejects every admin project route without a session (401) and uploads nothing', async () => {
    const id = '64b7f0c2a1b2c3d4e5f60718';
    const calls = [
      request(app).get('/api/admin/projects'),
      request(app).get(`/api/admin/projects/${id}`),
      request(app).post('/api/admin/projects').send(baseProject()),
      request(app).patch(`/api/admin/projects/${id}`).send({ title: 'x' }),
      request(app).delete(`/api/admin/projects/${id}`),
      request(app).patch(`/api/admin/projects/${id}/status`).send({ status: 'published' }),
      request(app).patch(`/api/admin/projects/${id}/featured`).send({ featured: true }),
      multipart(request(app).post('/api/admin/projects'), baseProject({ coverImage: { source: 'upload' } }), {
        coverImage: jpeg(),
      }),
    ];
    for (const call of calls) {
      const res = await call;
      assert.equal(res.status, 401, `${res.req.method} ${res.req.path}`);
    }
    assert.equal(fake.uploads.length, 0, 'no upload may happen without authentication');
    assert.equal(await Project.countDocuments(), 0);
  });

  it('rejects cross-site writes even with a valid cookie', async () => {
    await request(app)
      .post('/api/admin/projects')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example')
      .send(baseProject())
      .expect(403);
  });
});

describe('admin projects: create', () => {
  it('creates a draft from JSON with a generated slug and defaults', async () => {
    const res = await admin().post('/api/admin/projects').send(baseProject()).expect(201);
    const { project } = res.body.data;
    assert.equal(project.slug, 'modern-family-kitchen');
    assert.equal(project.status, 'draft');
    assert.equal(project.featured, false);
    assert.equal(project.publishedAt, null);
    assert.equal(project.coverImage, null);
    assert.deepEqual(project.images, []);
    assert.ok(project.id && !project._id && project.__v === undefined);
  });

  it('creates a project with a cover and additional images (multipart)', async () => {
    const project = await createWithImages({ title: 'Seaside Apartment', category: 'residential', location: 'Bandra, Mumbai' });
    assert.equal(fake.uploads.length, 3);
    assert.equal(project.coverImage.alt, 'Cover photo');
    assert.match(project.coverImage.secureUrl, /^https:\/\/res\.cloudinary\.com\//);
    assert.ok(project.coverImage.publicId.startsWith(`${FOLDER}/`));
    assert.equal(project.coverImage.width, 1600);
    assert.deepEqual(project.images.map((i) => i.alt), ['Photo 1', 'Photo 2']);
    assert.equal(project.location, 'Bandra, Mumbai');
  });

  it('gives duplicate titles unique slugs (-2, -3)', async () => {
    const a = await admin().post('/api/admin/projects').send(baseProject({ title: 'Twin Villa' })).expect(201);
    const b = await admin().post('/api/admin/projects').send(baseProject({ title: 'Twin  Villa!' })).expect(201);
    const c = await admin().post('/api/admin/projects').send(baseProject({ title: 'twin villa' })).expect(201);
    assert.deepEqual(
      [a, b, c].map((r) => r.body.data.project.slug),
      ['twin-villa', 'twin-villa-2', 'twin-villa-3'],
    );
  });

  it('rejects a custom slug that is already used (409) and reserved slugs (400)', async () => {
    const dup = await admin().post('/api/admin/projects').send(baseProject({ slug: 'twin-villa' })).expect(409);
    assert.ok(dup.body.details.slug);
    const reserved = await admin().post('/api/admin/projects').send(baseProject({ slug: 'featured' })).expect(400);
    assert.match(reserved.body.details.slug, /reserved/);
    const badFormat = await admin().post('/api/admin/projects').send(baseProject({ slug: 'Not A Slug!' })).expect(400);
    assert.ok(badFormat.body.details.slug);
  });

  it('validates required fields, allowed values and unknown fields', async () => {
    const res = await admin()
      .post('/api/admin/projects')
      .send({ title: '   ', category: 'spaceship', status: 'archived', shortDescription: 'x'.repeat(301), isAdmin: true })
      .expect(400);
    const d = res.body.details;
    assert.equal(d.title, 'Title is required.');
    assert.equal(d.category, 'Choose a valid category.');
    assert.equal(d.status, 'Status must be draft or published.');
    assert.match(d.shortDescription, /at most 300/);
    assert.ok(d._root, 'unknown keys are rejected');
  });

  it('rejects operator-injection payloads and strips HTML from text', async () => {
    await admin().post('/api/admin/projects').send(baseProject({ title: { $gt: '' } })).expect(400);
    const res = await admin()
      .post('/api/admin/projects')
      .send(baseProject({ title: '<b>Bold</b> <script>alert(1)</script>Loft', description: 'Line one\r\n<i>Line</i> two' }))
      .expect(201);
    assert.equal(res.body.data.project.title, 'Bold alert(1)Loft');
    assert.equal(res.body.data.project.description, 'Line one\nLine two');
  });

  it('refuses to publish a project without a cover image', async () => {
    const res = await admin().post('/api/admin/projects').send(baseProject({ status: 'published' })).expect(400);
    assert.match(res.body.details.coverImage, /cover image/i);
  });
});

describe('admin projects: upload validation', () => {
  const coverPlan = baseProject({ title: 'Upload Check', coverImage: { source: 'upload', alt: '' } });

  it('accepts JPEG, PNG and WebP', async () => {
    const data = baseProject({
      title: 'Format Check',
      coverImage: { source: 'upload' },
      images: [
        { source: 'upload', fileIndex: 0 },
        { source: 'upload', fileIndex: 1 },
      ],
    });
    await multipart(admin().post('/api/admin/projects'), data, {
      coverImage: jpeg(),
      images: [
        [PNG, { filename: 'a.png', contentType: 'image/png' }],
        [WEBP, { filename: 'b.webp', contentType: 'image/webp' }],
      ],
    }).expect(201);
    assert.equal(fake.uploads.length, 3);
  });

  it('rejects other formats by declared type', async () => {
    const res = await multipart(admin().post('/api/admin/projects'), coverPlan, {
      coverImage: [Buffer.from('GIF89a'), { filename: 'a.gif', contentType: 'image/gif' }],
    }).expect(400);
    assert.match(res.body.details.files, /not a JPEG, PNG or WebP/);
  });

  it('rejects files whose real content does not match (spoofed type)', async () => {
    const res = await multipart(admin().post('/api/admin/projects'), coverPlan, {
      coverImage: [Buffer.from('<html><script>alert(1)</script></html>'), { filename: 'evil.png', contentType: 'image/png' }],
    }).expect(400);
    assert.match(res.body.details.files, /not a valid JPEG, PNG or WebP/);
    // A real PNG declared as JPEG is refused too.
    await multipart(admin().post('/api/admin/projects'), coverPlan, {
      coverImage: [PNG, { filename: 'x.jpg', contentType: 'image/jpeg' }],
    }).expect(400);
  });

  it('rejects files over 5 MB with 413', async () => {
    const big = Buffer.concat([JPEG, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await multipart(admin().post('/api/admin/projects'), coverPlan, {
      coverImage: [big, { filename: 'big.jpg', contentType: 'image/jpeg' }],
    }).expect(413);
    assert.match(res.body.message, /5 MB/);
  });

  it('rejects more than 10 additional images per request', async () => {
    const images = Array.from({ length: 11 }, (_, i) => ({ source: 'upload', fileIndex: Math.min(i, 9) }));
    await multipart(admin().post('/api/admin/projects'), baseProject({ images }), {
      images: Array.from({ length: 11 }, () => jpeg()),
    }).expect(400);
  });

  it('rejects files that are not referenced by the image plan, and plan entries without files', async () => {
    const unused = await multipart(admin().post('/api/admin/projects'), baseProject({ images: [] }), {
      images: [jpeg()],
    }).expect(400);
    assert.match(unused.body.details.images, /must appear/);

    const missing = await admin()
      .post('/api/admin/projects')
      .send(baseProject({ images: [{ source: 'upload', fileIndex: 0 }] }))
      .expect(400);
    assert.match(missing.body.details['images.0'], /missing/);

    const coverMissing = await admin().post('/api/admin/projects').send(baseProject({ coverImage: { source: 'upload' } })).expect(400);
    assert.ok(coverMissing.body.details.coverImage);
  });

  it('rejects malformed multipart data', async () => {
    const res = await admin().post('/api/admin/projects').field('data', '{not json').expect(400);
    assert.match(res.body.message, /Malformed project data/);
  });

  it('never uploads anything when validation fails', () => {
    assert.equal(fake.uploads.length, 0);
  });

  it('rolls back successful uploads if another upload fails (502, nothing saved)', async () => {
    const before = await Project.countDocuments();
    fake.failUploadOn = 2;
    const data = baseProject({
      title: 'Partial Failure',
      coverImage: { source: 'upload' },
      images: [{ source: 'upload', fileIndex: 0 }, { source: 'upload', fileIndex: 1 }],
    });
    const res = await multipart(admin().post('/api/admin/projects'), data, { coverImage: jpeg(), images: [jpeg(), jpeg()] }).expect(502);
    assert.match(res.body.message, /Nothing was saved/);
    assert.equal(await Project.countDocuments(), before);
    assert.deepEqual([...fake.destroyed].sort(), [...fake.uploads].sort(), 'every successful upload is removed again');
    assert.ok(fake.uploads.length >= 1);
  });

  it('removes uploads again when the database save fails (slug taken during the upload)', async () => {
    await admin().post('/api/admin/projects').send(baseProject({ title: 'Slug Taken', slug: 'slug-taken' })).expect(201);
    fake.reset();
    // Simulate a slug conflict that appears between the check and the save.
    fake.onUpload = async () => {
      await Project.create(baseProject({ title: 'Racer', slug: 'race-slug' }));
    };
    await multipart(admin().post('/api/admin/projects'), baseProject({ slug: 'race-slug', coverImage: { source: 'upload' } }), {
      coverImage: jpeg(),
    }).expect(409);
    assert.deepEqual(fake.destroyed, fake.uploads);
  });
});

describe('admin projects: read', () => {
  it('gets a project by id; invalid id is 400, unknown id is 404', async () => {
    const created = await createWithImages({ title: 'Readable Project' }, 1);
    const res = await admin().get(`/api/admin/projects/${created.id}`).expect(200);
    assert.equal(res.body.data.project.title, 'Readable Project');
    assert.equal(res.body.data.project.images.length, 1);
    await admin().get('/api/admin/projects/not-an-id').expect(400);
    await admin().get('/api/admin/projects/64b7f0c2a1b2c3d4e5f60718').expect(404);
  });

  it('lists with search, filters, pagination and allow-listed sorting', async () => {
    const all = await admin().get('/api/admin/projects?limit=50').expect(200);
    const total = all.body.data.pagination.total;
    assert.ok(total >= 8);
    assert.equal(all.body.data.items[0].description, undefined, 'list omits the long description');

    const page = await admin().get('/api/admin/projects?limit=3&page=2&sort=title').expect(200);
    assert.equal(page.body.data.items.length, 3);
    assert.deepEqual(page.body.data.pagination, { page: 2, limit: 3, total, totalPages: Math.ceil(total / 3) });
    const allByTitle = (await admin().get('/api/admin/projects?limit=50&sort=title').expect(200)).body.data.items.map((p) => p.title);
    assert.deepEqual(allByTitle, [...allByTitle].sort(), 'sorted by title (binary order, as MongoDB sorts)');
    assert.deepEqual(page.body.data.items.map((p) => p.title), allByTitle.slice(3, 6));

    const search = await admin().get('/api/admin/projects?search=seaside').expect(200);
    assert.deepEqual(search.body.data.items.map((p) => p.title), ['Seaside Apartment']);

    const residential = await admin().get('/api/admin/projects?category=residential').expect(200);
    assert.ok(residential.body.data.items.every((p) => p.category === 'residential'));

    const drafts = await admin().get('/api/admin/projects?status=draft').expect(200);
    assert.ok(drafts.body.data.items.every((p) => p.status === 'draft'));

    const regexSearch = await admin().get('/api/admin/projects?search=.*').expect(200);
    assert.equal(regexSearch.body.data.items.length, 0, 'search text is escaped, not treated as a regex');

    await admin().get('/api/admin/projects?sort=passwordHash').expect(400);
    await admin().get('/api/admin/projects?status=deleted').expect(400);
    await admin().get('/api/admin/projects?limit=500').expect(400);
    await admin().get('/api/admin/projects?title[$ne]=x').expect(400);
  });
});

describe('admin projects: update', () => {
  it('updates only the fields sent and keeps the slug stable when the title changes', async () => {
    const created = (await admin().post('/api/admin/projects').send(baseProject({ title: 'Stable Slug', location: 'Thane' })).expect(201)).body.data.project;
    const res = await admin().patch(`/api/admin/projects/${created.id}`).send({ title: 'Renamed Project', displayOrder: 5 }).expect(200);
    const p = res.body.data.project;
    assert.equal(p.title, 'Renamed Project');
    assert.equal(p.slug, 'stable-slug');
    assert.equal(p.location, 'Thane');
    assert.equal(p.displayOrder, 5);
  });

  it('replaces the cover: new image saved first, old image deleted afterwards', async () => {
    const created = await createWithImages({ title: 'Cover Swap' }, 1);
    const oldCover = created.coverImage.publicId;
    fake.reset();

    const res = await multipart(admin().patch(`/api/admin/projects/${created.id}`), { coverImage: { source: 'upload', alt: 'New cover' } }, {
      coverImage: jpeg('new.jpg'),
    }).expect(200);
    const p = res.body.data.project;
    assert.equal(fake.uploads.length, 1);
    assert.equal(p.coverImage.publicId, fake.uploads[0]);
    assert.equal(p.coverImage.alt, 'New cover');
    assert.deepEqual(fake.destroyed, [oldCover]);
    assert.equal(p.images[0].publicId, created.images[0].publicId, 'additional images untouched');
  });

  it('removes and reorders images, updates alt text, deletes only removed images', async () => {
    const created = await createWithImages({ title: 'Image Edit' }, 3);
    const [a, b, c] = created.images.map((i) => i.publicId);
    fake.reset();

    const res = await multipart(
      admin().patch(`/api/admin/projects/${created.id}`),
      {
        images: [
          { source: 'existing', publicId: c, alt: 'Now first' },
          { source: 'upload', fileIndex: 0, alt: 'Brand new' },
          { source: 'existing', publicId: a, alt: 'Kept' },
        ],
      },
      { images: [jpeg()] },
    ).expect(200);
    const p = res.body.data.project;
    assert.deepEqual(p.images.map((i) => [i.publicId, i.alt]), [
      [c, 'Now first'],
      [fake.uploads[0], 'Brand new'],
      [a, 'Kept'],
    ]);
    assert.deepEqual(fake.destroyed, [b]);
    assert.equal(p.coverImage.publicId, created.coverImage.publicId);
  });

  it('cannot attach (and so later delete) an image that belongs to another project', async () => {
    const owner = await createWithImages({ title: 'Image Owner' }, 1);
    const thief = await createWithImages({ title: 'Image Thief' }, 0);
    fake.reset();
    const res = await admin()
      .patch(`/api/admin/projects/${thief.id}`)
      .send({ coverImage: { source: 'existing', publicId: owner.coverImage.publicId } })
      .expect(400);
    assert.match(res.body.details.coverImage, /does not belong/);
    assert.equal(fake.destroyed.length, 0);
    assert.equal(fake.uploads.length, 0);
  });

  it('on a concurrent change: 409, new uploads removed, existing images untouched', async () => {
    const created = await createWithImages({ title: 'Concurrent Edit' }, 1);
    fake.reset();
    // While the upload is in progress, someone else saves the project.
    fake.onUpload = async () => {
      await Project.updateOne({ _id: created.id }, { $set: { location: 'Changed elsewhere' }, $inc: { __v: 1 } });
    };
    const res = await multipart(admin().patch(`/api/admin/projects/${created.id}`), { coverImage: { source: 'upload' }, title: 'Mine' }, {
      coverImage: jpeg(),
    }).expect(409);
    assert.match(res.body.message, /changed elsewhere/);
    assert.deepEqual(fake.destroyed, fake.uploads, 'only the new, unsaved upload is removed');
    const stored = await Project.findById(created.id).lean();
    assert.equal(stored.coverImage.publicId, created.coverImage.publicId, 'old cover kept');
    assert.equal(stored.title, 'Concurrent Edit');
  });

  it('if deleting the old image fails, the update still succeeds with a warning', async () => {
    const created = await createWithImages({ title: 'Cleanup Failure' }, 1);
    fake.reset();
    fake.failDestroy = true;
    const res = await admin().patch(`/api/admin/projects/${created.id}`).send({ images: [] }).expect(200);
    assert.deepEqual(res.body.data.project.images, []);
    assert.equal(res.body.warnings.length, 1);
    assert.match(res.body.warnings[0], /could not be removed/);
  });

  it('rejects a slug already used by another project', async () => {
    const created = (await admin().post('/api/admin/projects').send(baseProject({ title: 'Slug Mover' })).expect(201)).body.data.project;
    await admin().patch(`/api/admin/projects/${created.id}`).send({ slug: 'twin-villa' }).expect(409);
    await admin().patch(`/api/admin/projects/${created.id}`).send({ slug: 'slug-mover-renamed' }).expect(200);
  });

  it('validates update input and ids', async () => {
    await admin().patch('/api/admin/projects/not-an-id').send({ title: 'x' }).expect(400);
    await admin().patch('/api/admin/projects/64b7f0c2a1b2c3d4e5f60718').send({ title: 'x' }).expect(404);
    const created = (await admin().post('/api/admin/projects').send(baseProject({ title: 'Validate Update' })).expect(201)).body.data.project;
    const res = await admin().patch(`/api/admin/projects/${created.id}`).send({ category: 'boat', displayOrder: 1.5 }).expect(400);
    assert.ok(res.body.details.category && res.body.details.displayOrder);
  });
});

describe('admin projects: status and featured', () => {
  it('publishes (sets publishedAt), unpublishes, and toggles featured', async () => {
    const created = await createWithImages({ title: 'Status Flow' }, 0);
    const pub = await admin().patch(`/api/admin/projects/${created.id}/status`).send({ status: 'published' }).expect(200);
    assert.equal(pub.body.data.project.status, 'published');
    const publishedAt = pub.body.data.project.publishedAt;
    assert.ok(publishedAt);

    const draft = await admin().patch(`/api/admin/projects/${created.id}/status`).send({ status: 'draft' }).expect(200);
    assert.equal(draft.body.data.project.status, 'draft');
    const again = await admin().patch(`/api/admin/projects/${created.id}/status`).send({ status: 'published' }).expect(200);
    assert.equal(again.body.data.project.publishedAt, publishedAt, 'first publish date is kept');

    const feat = await admin().patch(`/api/admin/projects/${created.id}/featured`).send({ featured: true }).expect(200);
    assert.equal(feat.body.data.project.featured, true);
  });

  it('cannot publish a project without a cover; rejects invalid bodies', async () => {
    const noCover = (await admin().post('/api/admin/projects').send(baseProject({ title: 'No Cover' })).expect(201)).body.data.project;
    const res = await admin().patch(`/api/admin/projects/${noCover.id}/status`).send({ status: 'published' }).expect(400);
    assert.ok(res.body.details.coverImage);
    assert.equal(res.body.message, 'Add a cover image before publishing this project.');
    await admin().patch(`/api/admin/projects/${noCover.id}/status`).send({ status: 'live' }).expect(400);
    await admin().patch(`/api/admin/projects/${noCover.id}/featured`).send({ featured: 'yes' }).expect(400);
    await admin().patch(`/api/admin/projects/${noCover.id}/featured`).send({ featured: true, title: 'x' }).expect(400);
  });
});

describe('admin projects: delete', () => {
  it('deletes the project and then all of its images', async () => {
    const created = await createWithImages({ title: 'To Delete' }, 2);
    fake.reset();
    await admin().delete(`/api/admin/projects/${created.id}`).expect(200);
    assert.equal(await Project.findById(created.id), null);
    assert.deepEqual(
      [...fake.destroyed].sort(),
      [created.coverImage.publicId, ...created.images.map((i) => i.publicId)].sort(),
    );
    await admin().delete(`/api/admin/projects/${created.id}`).expect(404);
  });

  it('still deletes the project if image cleanup fails, and reports it', async () => {
    const created = await createWithImages({ title: 'Delete Cleanup Failure' }, 1);
    fake.reset();
    fake.failDestroy = true;
    const res = await admin().delete(`/api/admin/projects/${created.id}`).expect(200);
    assert.match(res.body.warnings[0], /could not be removed/);
    assert.equal(await Project.findById(created.id), null);
  });

  it('never deletes an image that another project still uses', async () => {
    const a = await createWithImages({ title: 'Shared A' }, 0);
    // Simulate a legacy/shared reference created outside the API.
    await Project.create(
      baseProject({ title: 'Shared B', slug: 'shared-b', coverImage: { ...a.coverImage }, status: 'published' }),
    );
    fake.reset();
    await admin().delete(`/api/admin/projects/${a.id}`).expect(200);
    assert.deepEqual(fake.destroyed, [], 'the shared image is kept because Shared B still uses it');
  });

  it('only ever deletes images inside the projects folder', async () => {
    const { deleteUnusedImages } = await import('../src/services/projectService.js');
    const result = await deleteUnusedImages(['other-folder/x', 'modern-interia/gallery/y', `${FOLDER}/unused-1`]);
    assert.deepEqual(fake.destroyed, [`${FOLDER}/unused-1`]);
    assert.equal(result.deleted, 1);
  });
});

/* ================================================================== */

describe('public projects API', () => {
  const cover = (n) => ({
    secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${FOLDER}/pub-${n}.jpg`,
    publicId: `${FOLDER}/pub-${n}`,
    width: 1200,
    height: 900,
    alt: `Cover ${n}`,
  });

  before(async () => {
    await Project.deleteMany({});
    const docs = [
      { title: 'Published Kitchen A', category: 'kitchen', status: 'published', featured: true, displayOrder: 2 },
      { title: 'Published Kitchen B', category: 'kitchen', status: 'published', featured: false, displayOrder: 1 },
      { title: 'Published Office', category: 'commercial', status: 'published', featured: true, displayOrder: 3, location: 'Andheri' },
      { title: 'Published Bedroom', category: 'residential', status: 'published', featured: false, displayOrder: 4 },
      { title: 'Secret Draft Kitchen', category: 'kitchen', status: 'draft', featured: true, displayOrder: 0 },
      { title: 'Secret Draft Office', category: 'commercial', status: 'draft', featured: false, displayOrder: 0 },
    ];
    let n = 0;
    for (const doc of docs) {
      n += 1;
      await Project.create({
        ...doc,
        slug: doc.title.toLowerCase().replace(/\s+/g, '-'),
        shortDescription: `About ${doc.title}`,
        description: `Full story of ${doc.title}`,
        coverImage: cover(n),
        images: [cover(n + 100)],
        publishedAt: doc.status === 'published' ? new Date(2026, 0, n) : null,
      });
    }
  });

  it('lists only published projects, without internal fields', async () => {
    const res = await request(app).get('/api/projects').expect(200);
    const { items, pagination } = res.body.data;
    assert.equal(pagination.total, 4);
    assert.ok(items.every((p) => !p.title.startsWith('Secret Draft')));
    const raw = JSON.stringify(res.body);
    for (const internal of ['status', 'publicId', 'displayOrder', '__v', '"_id"', 'description']) {
      assert.ok(!raw.includes(internal), `public list must not include ${internal}`);
    }
    assert.deepEqual(Object.keys(items[0].coverImage).sort(), ['alt', 'height', 'url', 'width']);
    assert.deepEqual(items.map((p) => p.title).slice(0, 2), ['Published Kitchen B', 'Published Kitchen A'], 'default order is displayOrder');
  });

  it('filters by category and paginates', async () => {
    const kitchens = await request(app).get('/api/projects?category=kitchen').expect(200);
    assert.deepEqual(kitchens.body.data.items.map((p) => p.title), ['Published Kitchen B', 'Published Kitchen A']);

    const page2 = await request(app).get('/api/projects?limit=3&page=2').expect(200);
    assert.equal(page2.body.data.items.length, 1);
    assert.deepEqual(page2.body.data.pagination, { page: 2, limit: 3, total: 4, totalPages: 2 });
  });

  it('supports search, featured filter and allow-listed sort', async () => {
    const search = await request(app).get('/api/projects?search=andheri').expect(200);
    assert.deepEqual(search.body.data.items.map((p) => p.title), ['Published Office']);
    const draftSearch = await request(app).get('/api/projects?search=secret').expect(200);
    assert.equal(draftSearch.body.data.items.length, 0, 'drafts are not searchable publicly');

    const featured = await request(app).get('/api/projects?featured=true').expect(200);
    assert.deepEqual(featured.body.data.items.map((p) => p.title), ['Published Kitchen A', 'Published Office']);

    const newest = await request(app).get('/api/projects?sort=-publishedAt').expect(200);
    assert.equal(newest.body.data.items[0].title, 'Published Bedroom');
  });

  it('validates query parameters', async () => {
    await request(app).get('/api/projects?category=spaceship').expect(400);
    await request(app).get('/api/projects?limit=100').expect(400);
    await request(app).get('/api/projects?sort=status').expect(400);
    await request(app).get('/api/projects?status=draft').expect(400);
    await request(app).get('/api/projects?page=0').expect(400);
  });

  it('GET /api/projects/featured returns only published featured projects', async () => {
    const res = await request(app).get('/api/projects/featured').expect(200);
    assert.deepEqual(res.body.data.items.map((p) => p.title), ['Published Kitchen A', 'Published Office']);
    const limited = await request(app).get('/api/projects/featured?limit=1').expect(200);
    assert.equal(limited.body.data.items.length, 1);
    await request(app).get('/api/projects/featured?limit=50').expect(400);
  });

  it('GET /api/projects/:slug returns published details; drafts and unknown slugs are 404', async () => {
    const res = await request(app).get('/api/projects/published-office').expect(200);
    const { project } = res.body.data;
    assert.equal(project.description, 'Full story of Published Office');
    assert.equal(project.images.length, 1);
    assert.equal(project.images[0].url.startsWith('https://res.cloudinary.com/'), true);
    assert.equal(project.status, undefined);

    await request(app).get('/api/projects/secret-draft-kitchen').expect(404);
    await request(app).get('/api/projects/does-not-exist').expect(404);
    await request(app).get('/api/projects/Bad_Slug!').expect(400);
  });

  it('admin overview reports real project counts', async () => {
    const res = await admin().get('/api/admin/overview').expect(200);
    const projects = res.body.data.modules.find((m) => m.key === 'projects');
    assert.deepEqual([projects.count, projects.published, projects.drafts], [6, 4, 2]);
  });

  it('server and client category lists match', async () => {
    const { PROJECT_CATEGORIES } = await import('../src/constants/projectCategories.js');
    // The client file is plain ESM with no imports, so Node can load it directly.
    const client = await import(new URL('../../client/src/config/projectCategories.js', import.meta.url));
    assert.deepEqual(client.PROJECT_CATEGORY_OPTIONS, PROJECT_CATEGORIES.map((c) => ({ ...c })));
    const { PROJECT_LIMITS } = await import('../src/constants/projectCategories.js');
    assert.equal(client.PROJECT_IMAGE_LIMITS.maxImages, PROJECT_LIMITS.maxImages);
    assert.equal(client.PROJECT_IMAGE_LIMITS.maxUploadsPerSave, PROJECT_LIMITS.maxUploadsPerRequest);
    assert.equal(client.PROJECT_IMAGE_LIMITS.maxFileBytes, PROJECT_LIMITS.maxFileBytes);
  });
});
