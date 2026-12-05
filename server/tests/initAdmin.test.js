import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { startTestEnv, TEST_ADMIN } from './helpers.js';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let mongo;
let uri;

before(async () => {
  ({ mongo, uri } = await startTestEnv());
});

after(async () => {
  await mongo?.stop();
});

/** Runs the real init script as a separate process, like `npm run init-admin`. */
function runInit(env, args = []) {
  const result = spawnSync(process.execPath, ['src/scripts/initAdmin.js', ...args], {
    cwd: serverRoot,
    env: { ...process.env, NODE_ENV: 'development', MONGODB_URI: uri, ...env },
    encoding: 'utf8',
  });
  return { code: result.status, output: `${result.stdout}${result.stderr}` };
}

/** Reads the raw admin documents straight from the database. */
async function countAdmins() {
  const conn = await mongoose.createConnection(uri).asPromise();
  try {
    return await conn.collection('admins').find().toArray();
  } finally {
    await conn.close();
  }
}

describe('init-admin script', () => {
  it('refuses to run when credentials are missing', () => {
    const { code, output } = runInit({ ADMIN_EMAIL: '', ADMIN_PASSWORD: '' });
    assert.equal(code, 1);
    assert.match(output, /ADMIN_EMAIL is not set/);
    assert.match(output, /ADMIN_PASSWORD is not set/);
  });

  it('rejects a weak password', () => {
    const { code, output } = runInit({ ADMIN_EMAIL: TEST_ADMIN.email, ADMIN_PASSWORD: 'short' });
    assert.equal(code, 1);
    assert.match(output, /at least 12 characters/);
  });

  it('creates the admin with a bcrypt hash and never prints the password', async () => {
    const { code, output } = runInit({ ADMIN_EMAIL: TEST_ADMIN.email, ADMIN_PASSWORD: TEST_ADMIN.password });
    assert.equal(code, 0, output);
    assert.match(output, /Admin account created/);
    assert.ok(!output.includes(TEST_ADMIN.password), 'password must never be logged');

    const admins = await countAdmins();
    assert.equal(admins.length, 1);
    assert.match(admins[0].passwordHash, /^\$2b\$12\$/);
    assert.notEqual(admins[0].passwordHash, TEST_ADMIN.password);
  });

  it('does not create a duplicate on a second run (same or different email)', async () => {
    const same = runInit({ ADMIN_EMAIL: TEST_ADMIN.email, ADMIN_PASSWORD: TEST_ADMIN.password });
    assert.equal(same.code, 0);
    assert.match(same.output, /already exists/);

    const other = runInit({ ADMIN_EMAIL: 'someone-else@example.com', ADMIN_PASSWORD: 'Different1Password' });
    assert.match(other.output, /already exists/);

    assert.equal((await countAdmins()).length, 1);
  });

  it('--reset-password changes the hash only when the email matches', async () => {
    const before = (await countAdmins())[0].passwordHash;

    const wrong = runInit({ ADMIN_EMAIL: 'someone-else@example.com', ADMIN_PASSWORD: 'Different1Password' }, [
      '--reset-password',
    ]);
    assert.equal(wrong.code, 1);
    assert.equal((await countAdmins())[0].passwordHash, before);

    const ok = runInit({ ADMIN_EMAIL: TEST_ADMIN.email, ADMIN_PASSWORD: 'BrandNew1Password' }, ['--reset-password']);
    assert.equal(ok.code, 0, ok.output);
    assert.ok(!ok.output.includes('BrandNew1Password'));
    assert.notEqual((await countAdmins())[0].passwordHash, before);
  });
});
