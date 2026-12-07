import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

/**
 * Cache-Control: authentication and admin responses (including errors) are
 * sent with "no-store"; public API responses are left unchanged. Also checks
 * that setting and clearing the session cookie still works as before.
 * Runs in its own process (node --test isolates files), so the login rate
 * limit exercised at the end does not affect other test files.
 */
let mongo;
let app;
let db;

before(async () => {
  ({ mongo } = await startTestEnv());
  db = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { Admin } = await import('../src/models/Admin.js');
  const { hashPassword } = await import('../src/services/passwordService.js');

  await db.connectDB(process.env.MONGODB_URI);
  await Admin.init();
  await Admin.create({ email: TEST_ADMIN.email, passwordHash: await hashPassword(TEST_ADMIN.password) });
  app = createApp();
});

after(async () => {
  await db?.disconnectDB();
  await mongo?.stop();
});

const tokenCookie = (res) => res.headers['set-cookie']?.find((c) => c.startsWith('mi_admin_token='));
const assertNoStore = (res) => assert.equal(res.headers['cache-control'], 'no-store', `${res.req.method} ${res.req.path}`);
const CLEARED = /^mi_admin_token=; Path=\/api; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax$/;

async function login() {
  const res = await request(app).post('/api/auth/login').send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password }).expect(200);
  return { res, cookie: tokenCookie(res).split(';')[0] };
}

describe('Cache-Control on authentication responses', () => {
  it('successful login: no-store, and the session cookie is set exactly as before', async () => {
    const { res } = await login();
    assertNoStore(res);
    assert.match(tokenCookie(res), /^mi_admin_token=[^;]+; Max-Age=86400; Path=\/api; Expires=[^;]+; HttpOnly; SameSite=Lax$/);
  });

  it('login with an invalid body (400) and a wrong password (401): no-store, no cookie', async () => {
    const invalid = await request(app).post('/api/auth/login').send({}).expect(400);
    assertNoStore(invalid);
    assert.equal(tokenCookie(invalid), undefined);

    const wrong = await request(app).post('/api/auth/login').send({ email: TEST_ADMIN.email, password: 'Wrong-password-1' }).expect(401);
    assertNoStore(wrong);
    assert.equal(tokenCookie(wrong), undefined);
  });

  it('GET /api/auth/me: no-store when signed in (200), without a cookie (401) and with a forged cookie (401)', async () => {
    const { cookie } = await login();
    const ok = await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
    assertNoStore(ok);
    assert.equal(ok.body.data.admin.email, TEST_ADMIN.email);

    const anonymous = await request(app).get('/api/auth/me').expect(401);
    assertNoStore(anonymous);
    assert.equal(tokenCookie(anonymous), undefined);

    const forged = await request(app).get('/api/auth/me').set('Cookie', 'mi_admin_token=forged.token.value').expect(401);
    assertNoStore(forged);
    assert.equal(forged.body.message, 'Your session has expired. Please log in again.');
    assert.match(tokenCookie(forged), CLEARED);
  });

  it('POST /api/auth/logout: no-store and the cookie is cleared, with and without a session', async () => {
    const { cookie } = await login();
    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie).set('Origin', TEST_CLIENT_URL).expect(200);
    assertNoStore(out);
    assert.match(tokenCookie(out), CLEARED);
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);

    const anonymous = await request(app).post('/api/auth/logout').expect(200);
    assertNoStore(anonymous);
    assert.match(tokenCookie(anonymous), CLEARED);
  });
});

describe('Cache-Control on admin responses', () => {
  it('admin reads: no-store when signed in (200) and signed out (401)', async () => {
    const { cookie } = await login();
    for (const path of ['/api/admin/overview', '/api/admin/settings']) {
      assertNoStore(await request(app).get(path).set('Cookie', cookie).expect(200));
      assertNoStore(await request(app).get(path).expect(401));
    }
  });

  it('admin errors: unknown route (404), bad Origin (403) and forged cookie (401, cookie cleared) are no-store', async () => {
    const { cookie } = await login();
    assertNoStore(await request(app).get('/api/admin/not-a-real-route').set('Cookie', cookie).expect(404));

    const foreign = await request(app)
      .patch('/api/admin/settings/business')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example')
      .send({ tagline: 'x' })
      .expect(403);
    assertNoStore(foreign);

    const forged = await request(app).get('/api/admin/overview').set('Cookie', 'mi_admin_token=forged.token.value').expect(401);
    assertNoStore(forged);
    assert.match(tokenCookie(forged), CLEARED);
  });
});

describe('public API responses are unchanged', () => {
  it('does not add no-store to /api/settings, /api/services, /api/health or the API root', async () => {
    for (const path of ['/api/settings', '/api/services', '/api/health', '/']) {
      const res = await request(app).get(path).expect(200);
      assert.equal(res.headers['cache-control'], undefined, `${path} should keep the default caching headers`);
    }
  });

  it('does not match paths that only start with the same letters (e.g. /api/authors)', async () => {
    const res = await request(app).get('/api/authors').expect(404);
    assert.equal(res.headers['cache-control'], undefined);
  });
});

describe('rate-limited login', () => {
  it('a 429 from the login rate limiter is no-store too', async () => {
    let res;
    for (let i = 0; i < 10; i += 1) {
      res = await request(app).post('/api/auth/login').send({ email: TEST_ADMIN.email, password: 'Wrong-password-1' });
      if (res.status === 429) break;
    }
    assert.equal(res.status, 429);
    assertNoStore(res);
  });
});
