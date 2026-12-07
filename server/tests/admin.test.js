import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Phase 3A: token revocation (tokenVersion), the protected /api/admin router,
 * its dedicated rate limiter and query sanitization.
 * Runs in its own process (node --test isolates files), so the small admin
 * rate limit set below does not affect other test files.
 */
const ADMIN_LIMIT = 40;
const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let mongo;
let uri;
let app;
let db;
let Admin;
let mongoose;
let currentPassword = TEST_ADMIN.password;

before(async () => {
  ({ mongo, uri } = await startTestEnv());
  process.env.ADMIN_RATE_LIMIT_MAX = String(ADMIN_LIMIT);

  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  ({ Admin } = await import('../src/models/Admin.js'));
  const { hashPassword } = await import('../src/services/passwordService.js');
  mongoose = (await import('mongoose')).default;

  await db.connectDB(uri);
  await Admin.init();
  await Admin.create({ email: TEST_ADMIN.email, passwordHash: await hashPassword(TEST_ADMIN.password) });
  app = createApp();
});

after(async () => {
  await db?.disconnectDB();
  await mongo?.stop();
});

const tokenCookie = (res) => res.headers['set-cookie']?.find((c) => c.startsWith('mi_admin_token='));

/** Logs in and returns the "mi_admin_token=..." cookie pair. */
async function loginCookie(password = currentPassword) {
  const res = await request(app).post('/api/auth/login').send({ email: TEST_ADMIN.email, password }).expect(200);
  return tokenCookie(res).split(';')[0];
}

const rawAdmin = () => Admin.collection.findOne({});

describe('protected /api/admin router', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/admin/overview').expect(401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Authentication required.');
  });

  it('rejects a forged or tampered token with 401 and clears the cookie', async () => {
    await request(app).get('/api/admin/overview').set('Cookie', 'mi_admin_token=forged.token.value').expect(401);

    const cookie = await loginCookie();
    const tampered = `${cookie.slice(0, -3)}${cookie.endsWith('abc') ? 'xyz' : 'abc'}`;
    const res = await request(app).get('/api/admin/overview').set('Cookie', tampered).expect(401);
    assert.match(tokenCookie(res), /Expires=Thu, 01 Jan 1970/);
  });

  it('does not reveal which admin routes exist to unauthenticated users', async () => {
    await request(app).get('/api/admin/not-a-real-route').expect(401);
  });

  it('returns 404 for unknown admin routes once authenticated', async () => {
    const cookie = await loginCookie();
    await request(app).get('/api/admin/not-a-real-route').set('Cookie', cookie).expect(404);
  });

  it('GET /api/admin/overview returns real data without secrets or fake counts', async () => {
    const cookie = await loginCookie();
    const res = await request(app).get('/api/admin/overview').set('Cookie', cookie).expect(200);
    const { admin, system, modules } = res.body.data;

    assert.equal(admin.email, TEST_ADMIN.email);
    assert.equal(system.databaseName, 'modern-interia-test');
    assert.equal(typeof system.imageStorageConfigured, 'boolean');
    assert.deepEqual(
      modules.map((m) => m.key),
      ['projects', 'gallery', 'enquiries', 'testimonials', 'services'],
    );
    // Projects (3B), gallery (3C), enquiries (3D), testimonials (3E) and services (3F) are built: real counts.
    const [projects, gallery, enquiries, testimonials, services] = modules;
    for (const built of [projects, gallery, testimonials, services]) {
      assert.equal(built.available, true);
      assert.deepEqual([built.count, built.published, built.drafts], [0, 0, 0]);
    }
    assert.deepEqual(enquiries, { key: 'enquiries', label: 'Enquiries', available: true, count: 0, new: 0 });
    assert.equal(res.body.data.enquiries.total, 0);

    const raw = JSON.stringify(res.body);
    for (const forbidden of ['passwordHash', 'tokenVersion', 'singleton', '$2b$', 'test-only-secret', 'mongodb://']) {
      assert.ok(!raw.includes(forbidden), `response must not contain ${forbidden}`);
    }
  });

  it('blocks cross-site data-changing requests to admin routes (verifyOrigin)', async () => {
    const cookie = await loginCookie();
    const res = await request(app)
      .post('/api/admin/overview')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example')
      .expect(403);
    // CORS rejects the foreign origin first; verifyOrigin is the second layer behind it.
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /not allowed/);
  });
});

describe('session revocation (tokenVersion)', () => {
  it('login -> me -> logout -> the SAME token is rejected afterwards', async () => {
    const cookie = await loginCookie();
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
    await request(app).get('/api/admin/overview').set('Cookie', cookie).expect(200);

    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie).set('Origin', TEST_CLIENT_URL).expect(200);
    assert.match(tokenCookie(out), /Expires=Thu, 01 Jan 1970/);

    // Replaying the copied cookie must fail: it was revoked server-side.
    const me = await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);
    assert.equal(me.body.message, 'Your session has ended. Please log in again.');
    await request(app).get('/api/admin/overview').set('Cookie', cookie).expect(401);
  });

  it('logout increments tokenVersion; a new login works with the new version', async () => {
    const before = (await rawAdmin()).tokenVersion ?? 0;
    const cookie = await loginCookie();
    await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(200);
    assert.equal((await rawAdmin()).tokenVersion, before + 1);

    const fresh = await loginCookie();
    const decoded = jwt.decode(fresh.split('=')[1]);
    assert.equal(decoded.tv, before + 1);
    await request(app).get('/api/admin/overview').set('Cookie', fresh).expect(200);
  });

  it('logout signs out every session of the (single) admin', async () => {
    const laptop = await loginCookie();
    const phone = await loginCookie();
    await request(app).post('/api/auth/logout').set('Cookie', laptop).expect(200);
    await request(app).get('/api/auth/me').set('Cookie', phone).expect(401);
  });

  it('logout without a cookie, or with an invalid one, still succeeds and changes nothing', async () => {
    const before = (await rawAdmin()).tokenVersion;
    await request(app).post('/api/auth/logout').expect(200);
    await request(app).post('/api/auth/logout').set('Cookie', 'mi_admin_token=garbage').expect(200);
    assert.equal((await rawAdmin()).tokenVersion, before);
  });

  it('rejects tokens issued before token versioning existed (no tv claim)', async () => {
    const admin = await rawAdmin();
    const legacy = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      subject: String(admin._id),
      expiresIn: '1h',
      issuer: 'modern-interia-api',
      audience: 'modern-interia-admin',
    });
    await request(app).get('/api/auth/me').set('Cookie', `mi_admin_token=${legacy}`).expect(401);
  });

  it('keeps working for an existing admin record that has no tokenVersion field', async () => {
    await Admin.collection.updateOne({}, { $unset: { tokenVersion: '' } });
    assert.equal('tokenVersion' in (await rawAdmin()), false);

    const cookie = await loginCookie();
    assert.equal(jwt.decode(cookie.split('=')[1]).tv, 0, 'missing field is treated as version 0');
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);

    await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(200);
    assert.equal((await rawAdmin()).tokenVersion, 1, '$inc starts from 0 on a missing field');
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('password reset (init-admin --reset-password) invalidates existing tokens', async () => {
    const cookie = await loginCookie();
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
    const versionBefore = (await rawAdmin()).tokenVersion;

    const newPassword = 'ResetPassw0rd!2026';
    const result = spawnSync(process.execPath, ['src/scripts/initAdmin.js', '--reset-password'], {
      cwd: serverRoot,
      env: { ...process.env, NODE_ENV: 'development', MONGODB_URI: uri, ADMIN_EMAIL: TEST_ADMIN.email, ADMIN_PASSWORD: newPassword },
      encoding: 'utf8',
    });
    const output = `${result.stdout}${result.stderr}`;
    assert.equal(result.status, 0, output);
    assert.match(output, /All existing sessions have been signed out/);
    assert.ok(!output.includes(newPassword), 'password must never be printed');

    assert.equal((await rawAdmin()).tokenVersion, versionBefore + 1);
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);
    await request(app).get('/api/admin/overview').set('Cookie', cookie).expect(401);

    // Old password no longer works; the new one does.
    await request(app).post('/api/auth/login').send({ email: TEST_ADMIN.email, password: currentPassword }).expect(401);
    currentPassword = newPassword;
    const fresh = await loginCookie();
    await request(app).get('/api/admin/overview').set('Cookie', fresh).expect(200);
  });
});

describe('query sanitization', () => {
  it('sanitizeFilter is enabled, so operator objects cannot act as query operators', async () => {
    assert.equal(mongoose.get('sanitizeFilter'), true);
    // Without sanitization { $ne: null } would match the admin. With it, the
    // object is wrapped in $eq and refused (CastError -> HTTP 400 in the API).
    await assert.rejects(Admin.findOne({ email: { $ne: null } }), (err) => err.name === 'CastError');
    // Explicitly trusted operators still work for server-side code.
    assert.ok(await Admin.findOne({ email: mongoose.trusted({ $ne: null }) }));
  });

  it('login rejects operator-injection payloads at the validation layer', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } })
      .expect(400);
    assert.equal(res.body.details.email, 'Email is required.');
    assert.equal(res.body.details.password, 'Password is required.');
  });
});

describe('admin rate limiting', () => {
  it(`limits /api/admin/* to ${ADMIN_LIMIT} requests per window, separately from public endpoints`, async () => {
    const cookie = await loginCookie();
    let first429;
    for (let i = 0; i < ADMIN_LIMIT + 1 && !first429; i += 1) {
      const res = await request(app).get('/api/admin/overview').set('Cookie', cookie);
      assert.ok(res.headers.ratelimit, 'RateLimit header should be present');
      if (res.status === 429) first429 = res;
    }
    assert.ok(first429, 'expected a 429 after exceeding the admin limit');
    assert.match(first429.body.message, /Too many admin requests/);

    // Unauthenticated probing is limited too (limiter runs before auth).
    await request(app).get('/api/admin/overview').expect(429);

    // Public and auth endpoints keep working: they use the general API limiter.
    await request(app).get('/api/health').expect(200);
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
  });
});
