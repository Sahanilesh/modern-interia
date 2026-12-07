import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { startTestEnv, TEST_ADMIN, TEST_CLIENT_URL } from './helpers.js';

let mongo;
let app;
let db;
let Admin;
let hashPassword;
let createApp;

before(async () => {
  ({ mongo } = await startTestEnv());
  // Import AFTER env vars are set, because config is read once at import time.
  db = await import('../src/config/db.js');
  ({ createApp } = await import('../src/app.js'));
  ({ Admin } = await import('../src/models/Admin.js'));
  ({ hashPassword } = await import('../src/services/passwordService.js'));

  await db.connectDB(process.env.MONGODB_URI);
  await Admin.init();
  await Admin.create({ email: TEST_ADMIN.email, passwordHash: await hashPassword(TEST_ADMIN.password) });
  app = createApp();
});

after(async () => {
  await db?.disconnectDB();
  await mongo?.stop();
});

const getCookie = (res) => res.headers['set-cookie']?.find((c) => c.startsWith('mi_admin_token='));

describe('health & routing', () => {
  it('GET /api/health reports ok with database connected', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('GET / returns a short service description', async () => {
    const res = await request(app).get('/').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'modern-interia-api');
    assert.equal(res.body.health, '/api/health');
  });

  it('returns JSON 404 for unknown non-API routes', async () => {
    const res = await request(app).get('/nope').expect(404);
    assert.equal(res.body.success, false);
  });

  it('sets Helmet security headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(res.headers['content-security-policy']);
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('returns JSON 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /Route not found/);
  });

  it('has no public registration endpoint', async () => {
    await request(app).post('/api/auth/register').send(TEST_ADMIN).expect(404);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ')
      .expect(400);
    assert.match(res.body.message, /Malformed JSON/);
  });
});

describe('CORS & origin checks', () => {
  it('allows the configured client origin with credentials', async () => {
    const res = await request(app).get('/api/health').set('Origin', TEST_CLIENT_URL).expect(200);
    assert.equal(res.headers['access-control-allow-origin'], TEST_CLIENT_URL);
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  });

  it('rejects other origins', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example').expect(403);
    assert.equal(res.headers['access-control-allow-origin'], undefined);
  });
});

describe('admin authentication', () => {
  it('validates login input', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email' }).expect(400);
    assert.ok(res.body.details.email);
    assert.ok(res.body.details.password);
  });

  it('rejects a wrong password with a generic message', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_ADMIN.email, password: 'WrongPassword123' })
      .expect(401);
    assert.equal(res.body.message, 'Invalid email or password.');
    assert.equal(getCookie(res), undefined);
  });

  it('rejects an unknown email with the same generic message', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: TEST_ADMIN.password })
      .expect(401);
    assert.equal(res.body.message, 'Invalid email or password.');
  });

  it('GET /api/auth/me without a cookie is 401', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  it('GET /api/auth/me with a forged token is 401', async () => {
    await request(app).get('/api/auth/me').set('Cookie', 'mi_admin_token=forged.token.value').expect(401);
  });

  it('logs in, sets an HTTP-only cookie and never exposes the hash', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Origin', TEST_CLIENT_URL)
      .send({ email: `  ${TEST_ADMIN.email.toUpperCase()} `, password: TEST_ADMIN.password })
      .expect(200);

    const cookie = getCookie(res);
    assert.ok(cookie, 'auth cookie should be set');
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.match(cookie, /Path=\/api/);

    assert.equal(res.body.data.admin.email, TEST_ADMIN.email);
    const raw = JSON.stringify(res.body);
    assert.ok(!raw.includes('passwordHash'));
    assert.ok(!raw.includes('$2b$'));
    assert.ok(!raw.includes(cookie.split(';')[0].split('=')[1]), 'token must not be in the JSON body');
  });

  it('full session: login -> me -> logout -> me is 401', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send(TEST_ADMIN).expect(200);

    const me = await agent.get('/api/auth/me').expect(200);
    assert.equal(me.body.data.admin.email, TEST_ADMIN.email);
    assert.ok(me.body.data.admin.lastLoginAt);
    assert.equal(me.body.data.admin.passwordHash, undefined);

    const out = await agent.post('/api/auth/logout').expect(200);
    assert.match(getCookie(out), /Expires=Thu, 01 Jan 1970/);

    await agent.get('/api/auth/me').expect(401);
  });

  it('blocks cross-site POST requests (CSRF origin check)', async () => {
    // Simulate a browser on another site posting with the admin cookie attached.
    const login = await request(app).post('/api/auth/login').send(TEST_ADMIN).expect(200);
    const cookie = getCookie(login).split(';')[0];
    await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example')
      .expect(403);
  });

  it('database enforces a single admin account', async () => {
    await assert.rejects(
      Admin.create({ email: 'second@example.com', passwordHash: await hashPassword('Another1Password') }),
      (err) => err.code === 11000,
    );
    assert.equal(await Admin.countDocuments(), 1);
  });

  it('rate-limits repeated failed logins', async () => {
    let last;
    for (let i = 0; i < 6; i += 1) {
      last = await request(app).post('/api/auth/login').send({ email: TEST_ADMIN.email, password: 'Wrong-pass-1' });
    }
    assert.equal(last.status, 429);
    assert.match(last.body.message, /Too many login attempts/);
  });
});
