import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Phase 3G: website settings (admin + public API), settings images and the
 * initialisation script.
 *
 * Cloudinary is NEVER called: imageStorage.upload/destroy are replaced with an
 * in-memory fake that records every call.
 */
const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientConfig = (file) => pathToFileURL(path.resolve(serverRoot, '../client/src/config', file)).href;
let mongo;
let uri;
let app;
let db;
let WebsiteSettings;
let DEFAULT_SETTINGS;
let initializeSettings;
let deleteUnusedSettingsImages;
let readImageSize;
let cookie;

const SETTINGS = 'modern-interia/settings';
const fake = {
  counter: 0,
  uploads: [],
  destroyed: [],
  failDestroy: false,
  onUpload: null,
  reset() {
    Object.assign(this, { uploads: [], destroyed: [], failDestroy: false, onUpload: null });
  },
};

before(async () => {
  ({ mongo, uri } = await startTestEnv());
  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { Admin } = await import('../src/models/Admin.js');
  ({ WebsiteSettings } = await import('../src/models/WebsiteSettings.js'));
  ({ DEFAULT_SETTINGS } = await import('../src/data/defaultSettings.js'));
  ({ initializeSettings, deleteUnusedSettingsImages } = await import('../src/services/settingsService.js'));
  ({ readImageSize } = await import('../src/utils/imageSize.js'));
  const { hashPassword } = await import('../src/services/passwordService.js');
  const { imageStorage } = await import('../src/services/imageStorage.js');

  imageStorage.upload = async (buffer, { folder }) => {
    if (fake.onUpload) await fake.onUpload();
    fake.counter += 1;
    const publicId = `${folder}/test-${fake.counter}`;
    fake.uploads.push(publicId);
    return { publicId, secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`, width: 1600, height: 900 };
  };
  imageStorage.destroy = async (publicId) => {
    if (fake.failDestroy) throw new Error('simulated delete failure');
    fake.destroyed.push(publicId);
  };

  await db.connectDB(process.env.MONGODB_URI);
  await Promise.all([Admin.init(), WebsiteSettings.init()]);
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
  await WebsiteSettings.deleteMany({});
});

/* ---------- helpers ---------- */
const BASE = '/api/admin/settings';
const admin = () => ({
  get: (url) => request(app).get(url).set('Cookie', cookie),
  patch: (url) => request(app).patch(url).set('Cookie', cookie).set('Origin', TEST_CLIENT_URL),
});

/** Minimal image headers with real dimensions (enough for type and size detection). */
function png(width, height) {
  const b = Buffer.alloc(64);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'latin1');
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
}
function jpeg(width, height) {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, ...Buffer.alloc(14)]);
  const sof = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255, width >> 8, width & 255, 3, ...Buffer.alloc(9)]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.alloc(16)]);
}
function webpVp8x(width, height) {
  const b = Buffer.alloc(40);
  b.write('RIFF', 0, 'latin1');
  b.write('WEBP', 8, 'latin1');
  b.write('VP8X', 12, 'latin1');
  b.writeUIntLE(width - 1, 24, 3);
  b.writeUIntLE(height - 1, 27, 3);
  return b;
}
const file = (buffer, name = 'image.png', contentType = 'image/png') => [buffer, { filename: name, contentType }];

function multipart(req, data, files = {}) {
  req.field('data', JSON.stringify(data));
  for (const [field, f] of Object.entries(files)) req.attach(field, ...f);
  return req;
}

const stored = (publicId, extra = {}) => ({
  secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`,
  publicId,
  width: 1600,
  height: 900,
  alt: '',
  ...extra,
});

const getPublic = async () => (await request(app).get('/api/settings').expect(200)).body.data.settings;
const doc = () => WebsiteSettings.findOne({ key: 'site' }).lean();

/* ================================================================ */

describe('image size reader', () => {
  it('reads PNG, JPEG and WebP dimensions from the file header', () => {
    assert.deepEqual(readImageSize(png(1600, 900), 'image/png'), { width: 1600, height: 900 });
    assert.deepEqual(readImageSize(jpeg(1200, 800), 'image/jpeg'), { width: 1200, height: 800 });
    assert.deepEqual(readImageSize(webpVp8x(640, 480), 'image/webp'), { width: 640, height: 480 });
  });

  it('returns null for unreadable data', () => {
    assert.equal(readImageSize(Buffer.alloc(10), 'image/png'), null);
    assert.equal(readImageSize(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]), 'image/jpeg'), null);
    assert.equal(readImageSize('not a buffer', 'image/png'), null);
  });
});

describe('initialisation and the singleton', () => {
  it('the public API returns the built-in defaults before settings exist, without creating anything', async () => {
    const settings = await getPublic();
    assert.equal(settings.business.businessName, 'Modern Interia');
    assert.equal(settings.business.primaryPhone, '+91 99877 60654');
    assert.equal(await WebsiteSettings.countDocuments(), 0, 'a public GET never writes');
  });

  it('the admin GET creates the settings once from the existing website content', async () => {
    const res = await admin().get(BASE).expect(200);
    const { settings } = res.body.data;
    for (const section of Object.keys(DEFAULT_SETTINGS)) {
      assert.deepEqual(
        Object.fromEntries(Object.entries(settings[section])),
        JSON.parse(JSON.stringify(DEFAULT_SETTINGS[section])),
        `${section} defaults`,
      );
    }
    await admin().get(BASE).expect(200);
    assert.equal(await WebsiteSettings.countDocuments(), 1);
  });

  it('concurrent first requests still create exactly one document', async () => {
    await Promise.all(Array.from({ length: 8 }, () => admin().get(BASE).expect(200)));
    assert.equal(await WebsiteSettings.countDocuments(), 1);
  });

  it('the database refuses a second settings document, and the key cannot change', async () => {
    await WebsiteSettings.create({});
    await assert.rejects(WebsiteSettings.create({}), (err) => err.code === 11000);
    await assert.rejects(WebsiteSettings.create({ key: 'other' }), /key/);
    const settings = await WebsiteSettings.findOne();
    settings.key = 'changed';
    assert.equal(settings.key, 'site', 'key is immutable');
  });

  it('initializeSettings is idempotent and never overwrites admin edits', async () => {
    assert.deepEqual(await initializeSettings(), { created: true });
    await admin().patch(`${BASE}/business`).send({ tagline: 'Edited by the admin' }).expect(200);
    assert.deepEqual(await initializeSettings(), { created: false });
    assert.equal((await doc()).business.tagline, 'Edited by the admin');
    assert.equal(await WebsiteSettings.countDocuments(), 1);
  });

  it('fields missing from an older document are filled with the defaults when read', async () => {
    await WebsiteSettings.collection.insertOne({ key: 'site', business: { businessName: 'Older Name' } });
    const { settings } = (await admin().get(BASE).expect(200)).body.data;
    assert.equal(settings.business.businessName, 'Older Name');
    assert.equal(settings.business.city, 'Mumbai');
    assert.equal(settings.footer.copyrightText, DEFAULT_SETTINGS.footer.copyrightText);
    assert.equal(settings.hours.days.length, 7);
  });

  it('the npm script runs twice without duplicates and without printing the database URI', async () => {
    const run = () =>
      spawnSync(process.execPath, ['src/scripts/initSettings.js'], {
        cwd: serverRoot,
        env: { ...process.env, NODE_ENV: 'development', MONGODB_URI: uri },
        encoding: 'utf8',
      });
    const first = run();
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /Created the settings from the current website content/);
    await WebsiteSettings.updateOne({ key: 'site' }, { $set: { 'business.tagline': 'Admin tagline' } });
    const second = run();
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /already existed and were left unchanged/);
    assert.equal(await WebsiteSettings.countDocuments(), 1);
    assert.equal((await doc()).business.tagline, 'Admin tagline');
    assert.ok(!`${first.stdout}${first.stderr}${second.stdout}`.includes(uri), 'database URI must not be printed');
  });

  it('the script refuses to run without MONGODB_URI', () => {
    const result = spawnSync(process.execPath, ['src/scripts/initSettings.js'], {
      cwd: serverRoot,
      env: { ...process.env, NODE_ENV: 'development', MONGODB_URI: '' },
      encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /MONGODB_URI is not set/);
  });
});

describe('authentication', () => {
  it('reading and changing settings require the admin session', async () => {
    await request(app).get(BASE).expect(401);
    await request(app).patch(`${BASE}/business`).set('Origin', TEST_CLIENT_URL).send({ tagline: 'Hacked' }).expect(401);
    await request(app)
      .patch(`${BASE}/branding`)
      .set('Origin', TEST_CLIENT_URL)
      .attach('logo', ...file(png(400, 100)))
      .expect(401);
    assert.equal(fake.uploads.length, 0, 'nothing uploaded without a session');
    assert.equal(await WebsiteSettings.countDocuments(), 0);
  });

  it('writes from another website are refused (Origin check)', async () => {
    await request(app).patch(`${BASE}/business`).set('Cookie', cookie).set('Origin', 'https://evil.example').send({ tagline: 'x' }).expect(403);
  });
});

describe('updating sections', () => {
  it('business: saves, trims, lower-cases the email and keeps other fields and sections', async () => {
    await admin().get(BASE);
    const res = await admin()
      .patch(`${BASE}/business`)
      .send({ businessEmail: '  Hello@Example.COM ', alternatePhone: '98200 12345', businessAddress: 'Shop 4, <b>Link Road</b>' })
      .expect(200);
    assert.equal(res.body.message, 'Business information saved.');
    const { business, homepage } = res.body.data.settings;
    assert.equal(business.businessEmail, 'hello@example.com');
    assert.equal(business.alternatePhone, '98200 12345');
    assert.equal(business.businessAddress, 'Shop 4, Link Road', 'HTML removed');
    assert.equal(business.businessName, 'Modern Interia', 'untouched field kept');
    assert.deepEqual(homepage, JSON.parse(JSON.stringify(DEFAULT_SETTINGS.homepage)), 'other section untouched');
  });

  it('business: invalid email, phone, postal code and empty required fields are rejected', async () => {
    const res = await admin()
      .patch(`${BASE}/business`)
      .send({ businessEmail: 'not-an-email', primaryPhone: '12345', whatsappNumber: '', postalCode: '#!', businessName: '   ' })
      .expect(400);
    const { details } = res.body;
    assert.match(details.businessEmail, /valid email/);
    assert.match(details.primaryPhone, /10-digit/);
    assert.match(details.whatsappNumber, /10-digit/);
    assert.match(details.postalCode, /postal code/);
    assert.match(details.businessName, /required/);
    assert.equal(await WebsiteSettings.countDocuments(), 0, 'nothing written');
  });

  it('unknown fields, unknown sections and empty updates are rejected', async () => {
    const unknown = await admin().patch(`${BASE}/business`).send({ tagline: 'ok', isAdmin: true }).expect(400);
    assert.match(JSON.stringify(unknown.body.details), /isAdmin/);
    await admin().patch(`${BASE}/business`).send({ key: 'other' }).expect(400);
    await admin().patch(`${BASE}/business`).send({ createdAt: '2020-01-01' }).expect(400);
    await admin().patch(`${BASE}/passwords`).send({ tagline: 'x' }).expect(400);
    await admin().patch(`${BASE}/hours`).send({ showOnWebsite: true }).expect(400, /Section must be one of/);
    const empty = await admin().patch(`${BASE}/footer`).send({}).expect(400);
    assert.equal(empty.body.message, 'Nothing to update.');
    await admin().patch(`${BASE}/business`).send({ businessName: { $ne: null } }).expect(400);
  });

  it('homepage: button links must be pages of this site or http(s) links', async () => {
    for (const bad of ['javascript:alert(1)', '//evil.example', 'contact', 'data:text/html,hi', '/contact page', 'ftp://example.com']) {
      const res = await admin().patch(`${BASE}/homepage`).send({ primaryButtonLink: bad }).expect(400);
      assert.match(res.body.details.primaryButtonLink, /starting with \//, bad);
    }
    for (const good of ['/contact', '/services#modular-kitchens', 'https://example.com/brochure']) {
      await admin().patch(`${BASE}/homepage`).send({ primaryButtonLink: good }).expect(200);
    }
  });

  it('homepage: the secondary button needs both text and a link, or neither', async () => {
    await admin().patch(`${BASE}/homepage`).send({ secondaryButtonLink: '' }).expect(400, /Add a link for the secondary button/);
    await admin().patch(`${BASE}/homepage`).send({ secondaryButtonText: '', secondaryButtonLink: '' }).expect(200);
    await admin().patch(`${BASE}/homepage`).send({ secondaryButtonLink: '/about' }).expect(400, /Add text for the secondary button/);
    const res = await admin().patch(`${BASE}/homepage`).send({ heroHeading: 'New heading', heroSubheading: '' }).expect(200);
    assert.equal(res.body.data.settings.homepage.heroHeading, 'New heading');
    assert.equal(res.body.data.settings.homepage.heroSubheading, '');
  });

  it('about: multi-paragraph description, optional experience text, limits', async () => {
    const res = await admin()
      .patch(`${BASE}/about`)
      .send({ aboutDescription: 'First paragraph.\r\n\r\n\r\nSecond <script>alert(1)</script>paragraph.', experienceText: 'Serving Mumbai homeowners' })
      .expect(200);
    assert.equal(res.body.data.settings.about.aboutDescription, 'First paragraph.\n\nSecond alert(1)paragraph.');
    assert.equal(res.body.data.settings.about.experienceText, 'Serving Mumbai homeowners');
    await admin().patch(`${BASE}/about`).send({ aboutHeading: 'x'.repeat(121) }).expect(400, /at most 120/);
  });

  it('social: https links on the right website only; empty clears a link', async () => {
    await admin().patch(`${BASE}/social`).send({ instagramUrl: 'https://www.instagram.com/moderninteria' }).expect(200);
    const bad = {
      instagramUrl: 'http://instagram.com/x',
      facebookUrl: 'https://facebook.com.evil.example/page',
      linkedinUrl: 'javascript:alert(1)',
      youtubeUrl: 'https://user:pass@youtube.com/x',
      pinterestUrl: 'https://example.com/pinterest',
    };
    const res = await admin().patch(`${BASE}/social`).send(bad).expect(400);
    assert.deepEqual(Object.keys(res.body.details).sort(), Object.keys(bad).sort());
    assert.equal((await doc()).social.instagramUrl, 'https://www.instagram.com/moderninteria', 'unchanged after a rejected save');
    await admin().patch(`${BASE}/social`).send({ instagramUrl: '' }).expect(200);
    assert.equal((await doc()).social.instagramUrl, '');
  });

  it('business hours: a separate schedule per day, validated', async () => {
    const days = DEFAULT_SETTINGS.hours.days.map((d) => ({ ...d }));
    days[0] = { day: 'monday', isOpen: true, opensAt: '10:00', closesAt: '19:00', note: '' };
    days[5] = { day: 'saturday', isOpen: true, opensAt: '11:00', closesAt: '16:00', note: 'Site visits by appointment' };
    days[6] = { day: 'sunday', isOpen: false, opensAt: '10:00', closesAt: '12:00', note: 'Closed' };
    const res = await admin().patch(`${BASE}/business-hours`).send({ showOnWebsite: true, days }).expect(200);
    assert.equal(res.body.message, 'Business hours saved.');
    const saved = res.body.data.settings.hours.days;
    assert.deepEqual(saved[5], days[5]);
    assert.deepEqual(saved[6], { day: 'sunday', isOpen: false, opensAt: '', closesAt: '', note: 'Closed' }, 'closed day has no times');

    const invalid = days.map((d) => ({ ...d }));
    invalid[0] = { day: 'monday', isOpen: true, opensAt: '19:00', closesAt: '10:00', note: '' };
    invalid[1] = { day: 'tuesday', isOpen: true, opensAt: '', closesAt: '', note: '' };
    invalid[2] = { day: 'wednesday', isOpen: true, opensAt: '25:00', closesAt: '18:00', note: '' };
    const err = await admin().patch(`${BASE}/business-hours`).send({ days: invalid }).expect(400);
    assert.match(err.body.details['days.0.closesAt'], /after the opening time/);
    assert.match(err.body.details['days.1.opensAt'], /opening time/);
    assert.match(err.body.details['days.2.opensAt'], /24-hour/);
    await admin().patch(`${BASE}/business-hours`).send({ days: days.slice(0, 6) }).expect(400, /all seven days/);
    await admin().patch(`${BASE}/business-hours`).send({ days: [...days].reverse() }).expect(400, /Monday to Sunday/);
  });

  it('footer and SEO: saved, with length limits', async () => {
    await admin().patch(`${BASE}/footer`).send({ copyrightText: 'Modern Interia LLP. All rights reserved.' }).expect(200);
    await admin().patch(`${BASE}/seo`).send({ defaultMetaTitle: 'x'.repeat(71) }).expect(400, /at most 70/);
    await admin().patch(`${BASE}/seo`).send({ defaultMetaDescription: 'x'.repeat(161) }).expect(400, /at most 160/);
    const res = await admin().patch(`${BASE}/seo`).send({ defaultMetaTitle: 'Modern Interia | Interiors in Mumbai' }).expect(200);
    assert.equal(res.body.data.settings.seo.defaultMetaTitle, 'Modern Interia | Interiors in Mumbai');
    assert.equal(res.body.data.settings.footer.copyrightText, 'Modern Interia LLP. All rights reserved.');
  });

  it('saving one section never resets another (including images)', async () => {
    await admin().get(BASE);
    await WebsiteSettings.updateOne({ key: 'site' }, { $set: { 'homepage.heroImage': stored(`${SETTINGS}/hero`), 'branding.logo': stored(`${SETTINGS}/logo`) } });
    await admin().patch(`${BASE}/business`).send({ tagline: 'New tagline' }).expect(200);
    await admin().patch(`${BASE}/homepage`).send({ heroHeading: 'New heading' }).expect(200);
    const after = await doc();
    assert.equal(after.homepage.heroImage.publicId, `${SETTINGS}/hero`);
    assert.equal(after.branding.logo.publicId, `${SETTINGS}/logo`);
    assert.equal(after.business.tagline, 'New tagline');
    assert.equal(after.homepage.heroDescription, DEFAULT_SETTINGS.homepage.heroDescription);
    assert.deepEqual(fake.destroyed, []);
  });
});

describe('images', () => {
  it('uploads a hero image to the settings folder with alt text; the public API returns only url/alt/size', async () => {
    const res = await multipart(admin().patch(`${BASE}/homepage`), { heroImageAlt: 'Our finished living room' }, { heroImage: file(png(1920, 1080)) }).expect(200);
    const hero = res.body.data.settings.homepage.heroImage;
    assert.ok(hero.publicId.startsWith(`${SETTINGS}/`));
    assert.equal(hero.alt, 'Our finished living room');
    const publicHero = (await getPublic()).homepage.heroImage;
    assert.deepEqual(Object.keys(publicHero).sort(), ['alt', 'height', 'url', 'width']);
    assert.equal(publicHero.url, hero.secureUrl);
  });

  it('rejects images that are too small, not square (favicon), too heavy (favicon) or unreadable, before uploading', async () => {
    await multipart(admin().patch(`${BASE}/homepage`), {}, { heroImage: file(png(800, 600)) }).expect(400, /at least 1200 × 600 px/);
    await multipart(admin().patch(`${BASE}/branding`), {}, { favicon: file(png(64, 48)) }).expect(400, /must be square/);
    const heavy = Buffer.concat([png(512, 512), Buffer.alloc(1024 * 1024)]);
    await multipart(admin().patch(`${BASE}/branding`), {}, { favicon: file(heavy) }).expect(413, /1 MB or smaller/);
    const noSize = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
    await multipart(admin().patch(`${BASE}/about`), {}, { aboutImage: file(noSize, 'a.jpg', 'image/jpeg') }).expect(400, /size could not be read/);
    assert.deepEqual(fake.uploads, [], 'nothing uploaded');
  });

  it('rejects files that are not really images, and images sent to the wrong section', async () => {
    const html = Buffer.from('<html><script>alert(1)</script></html>');
    await multipart(admin().patch(`${BASE}/branding`), {}, { logo: file(html, 'logo.png') }).expect(400, /Unsupported image type/);
    await multipart(admin().patch(`${BASE}/homepage`), {}, { logo: file(png(400, 100)) }).expect(400, /cannot be uploaded in the homepage section/);
    assert.deepEqual(fake.uploads, []);
  });

  it('replacing an image deletes the old one AFTER saving; removing deletes it; file + remove is refused', async () => {
    await multipart(admin().patch(`${BASE}/branding`), {}, { logo: file(webpVp8x(400, 120), 'logo.webp', 'image/webp') }).expect(200);
    const first = (await doc()).branding.logo.publicId;
    await multipart(admin().patch(`${BASE}/branding`), {}, { logo: file(jpeg(500, 150), 'logo.jpg', 'image/jpeg') }).expect(200);
    const second = (await doc()).branding.logo.publicId;
    assert.notEqual(first, second);
    assert.deepEqual(fake.destroyed, [first]);

    await multipart(admin().patch(`${BASE}/branding`), { removeLogo: true }, { logo: file(png(400, 100)) }).expect(400, /not both/);
    await admin().patch(`${BASE}/branding`).send({ removeLogo: true }).expect(200);
    assert.equal((await doc()).branding.logo, null);
    assert.deepEqual(fake.destroyed, [first, second]);
  });

  it('alt text can be changed without uploading a new image', async () => {
    await multipart(admin().patch(`${BASE}/about`), {}, { aboutImage: file(png(1200, 900)) }).expect(200);
    await admin().patch(`${BASE}/about`).send({ aboutImageAlt: 'Our team at a site visit' }).expect(200);
    const about = (await doc()).about.aboutImage;
    assert.equal(about.alt, 'Our team at a site visit');
    assert.equal(fake.uploads.length, 1);
    assert.deepEqual(fake.destroyed, []);
  });

  it('a concurrent change to the same image returns 409 and removes the new upload; the other image is kept', async () => {
    await multipart(admin().patch(`${BASE}/seo`), {}, { ogImage: file(png(1200, 630)) }).expect(200);
    const original = (await doc()).seo.ogImage.publicId;
    fake.onUpload = async () => {
      fake.onUpload = null;
      await WebsiteSettings.updateOne({ key: 'site' }, { $set: { 'seo.ogImage': stored(`${SETTINGS}/from-other-tab`) } });
    };
    await multipart(admin().patch(`${BASE}/seo`), { defaultMetaTitle: 'Mine' }, { ogImage: file(png(1200, 630)) }).expect(409);
    const after = await doc();
    assert.equal(after.seo.ogImage.publicId, `${SETTINGS}/from-other-tab`);
    assert.equal(after.seo.defaultMetaTitle, DEFAULT_SETTINGS.seo.defaultMetaTitle, 'nothing from the failed save was written');
    assert.ok(fake.destroyed.includes(fake.uploads.at(-1)), 'new upload discarded');
    assert.ok(!fake.destroyed.includes(original) && !fake.destroyed.includes(`${SETTINGS}/from-other-tab`));
  });

  it('a failed deletion of the old image is a warning, not an error', async () => {
    await multipart(admin().patch(`${BASE}/branding`), {}, { favicon: file(png(64, 64)) }).expect(200);
    fake.failDestroy = true;
    const res = await admin().patch(`${BASE}/branding`).send({ removeFavicon: true }).expect(200);
    assert.match(res.body.warnings[0], /could not be removed from image storage/);
    assert.equal((await doc()).branding.favicon, null);
  });

  it('never deletes images outside the settings folder, or still used by another settings field', async () => {
    await admin().get(BASE);
    const shared = `${SETTINGS}/shared`;
    await WebsiteSettings.updateOne(
      { key: 'site' },
      { $set: { 'homepage.heroImage': stored('modern-interia/gallery/kitchen'), 'branding.logo': stored(shared), 'seo.ogImage': stored(shared) } },
    );
    await admin().patch(`${BASE}/homepage`).send({ removeHeroImage: true }).expect(200);
    await admin().patch(`${BASE}/branding`).send({ removeLogo: true }).expect(200);
    assert.deepEqual(fake.destroyed, [], 'gallery image and the still-used shared image are kept');
    const result = await deleteUnusedSettingsImages(['modern-interia/projects/p1', 'modern-interia/services/s1', `${SETTINGS}/../projects/p1`]);
    assert.equal(result.deleted, 0);
    assert.ok(!fake.destroyed.includes('modern-interia/projects/p1'));
    await admin().patch(`${BASE}/seo`).send({ removeOgImage: true }).expect(200);
    assert.deepEqual(fake.destroyed, [shared], 'deleted once nothing uses it any more');
  });
});

describe('public API', () => {
  it('returns only public fields: no ids, keys, timestamps or Cloudinary public ids', async () => {
    await admin().get(BASE);
    await WebsiteSettings.updateOne({ key: 'site' }, { $set: { 'branding.logo': stored(`${SETTINGS}/logo`, { alt: 'Logo' }) } });
    const res = await request(app).get('/api/settings').expect(200);
    const text = JSON.stringify(res.body);
    for (const forbidden of ['_id', '"key"', 'createdAt', 'updatedAt', '__v', 'publicId', 'secureUrl', 'owner@example.com']) {
      assert.ok(!text.includes(forbidden), `must not include ${forbidden}`);
    }
    assert.deepEqual(Object.keys(res.body.data.settings).sort(), ['about', 'branding', 'business', 'footer', 'homepage', 'hours', 'seo', 'social']);
    assert.equal(res.body.data.settings.branding.logo.url, stored(`${SETTINGS}/logo`).secureUrl);
  });

  it('business hours are only included when the admin chooses to show them', async () => {
    const days = DEFAULT_SETTINGS.hours.days.map((d) => (d.day === 'monday' ? { ...d, isOpen: true, opensAt: '10:00', closesAt: '18:00' } : d));
    await admin().patch(`${BASE}/business-hours`).send({ showOnWebsite: false, days }).expect(200);
    assert.deepEqual((await getPublic()).hours, { showOnWebsite: false, days: [] });
    await admin().patch(`${BASE}/business-hours`).send({ showOnWebsite: true }).expect(200);
    const hours = (await getPublic()).hours;
    assert.equal(hours.showOnWebsite, true);
    assert.deepEqual(hours.days[0], { day: 'monday', isOpen: true, opensAt: '10:00', closesAt: '18:00', note: '' });
  });

  it('reflects saved changes', async () => {
    await admin().patch(`${BASE}/business`).send({ primaryPhone: '+44 20 7946 0958' }).expect(200);
    assert.equal((await getPublic()).business.primaryPhone, '+44 20 7946 0958');
  });

  it('is read-only: other methods are not found and change nothing', async () => {
    for (const method of ['post', 'put', 'patch', 'delete']) {
      await request(app)[method]('/api/settings').set('Origin', TEST_CLIENT_URL).send({ business: { businessName: 'Hacked' } }).expect(404);
    }
    assert.equal(await WebsiteSettings.countDocuments(), 0);
    assert.equal((await getPublic()).business.businessName, 'Modern Interia');
  });
});

describe('client and server configuration', () => {
  it('client defaults and limits match the server', async () => {
    const client = await import(clientConfig('defaultSettings.js'));
    const clientRules = await import(clientConfig('settings.js'));
    const serverRules = await import('../src/constants/settings.js');
    assert.deepEqual(JSON.parse(JSON.stringify(client.DEFAULT_SETTINGS)), JSON.parse(JSON.stringify(DEFAULT_SETTINGS)));
    assert.deepEqual(clientRules.SETTINGS_LIMITS, serverRules.SETTINGS_LIMITS);
    assert.deepEqual(clientRules.SETTINGS_IMAGES, serverRules.SETTINGS_IMAGES);
    assert.deepEqual(clientRules.SOCIAL_PLATFORMS, serverRules.SOCIAL_PLATFORMS);
    assert.deepEqual(clientRules.DAYS_OF_WEEK, serverRules.DAYS_OF_WEEK);
  });
});
