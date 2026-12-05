import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Test environment: a throwaway in-memory MongoDB plus test-only settings.
 * These values are NOT real credentials and never touch MongoDB Atlas.
 */
export const TEST_CLIENT_URL = 'http://localhost:5173';
export const TEST_ADMIN = { email: 'owner@example.com', password: 'TestPassw0rd!2026' };

export async function startTestEnv() {
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri('modern-interia-test');

  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGODB_URI: uri,
    JWT_SECRET: 'test-only-secret-that-is-at-least-32-characters-long',
    CLIENT_URL: TEST_CLIENT_URL,
  });

  return { mongo, uri };
}
