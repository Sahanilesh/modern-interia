/**
 * Creates the website settings in MongoDB from the content the website showed
 * before Phase 3G (src/data/defaultSettings.js).
 *
 *   npm run init-settings
 *
 * Safe to run more than once: if the settings already exist they are left
 * exactly as they are (admin edits are never overwritten), and a second
 * settings document is never created. Reads MONGODB_URI from server/.env.
 * Never prints credentials.
 */
import { config } from '../config/env.js';
import { connectDB, disconnectDB, redactMongoUri } from '../config/db.js';
import { initializeSettings } from '../services/settingsService.js';

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exitCode = 1;
}

async function run() {
  if (!config.mongodbUri) return fail('MONGODB_URI is not set in server/.env.');

  try {
    await connectDB(config.mongodbUri);
  } catch (err) {
    return fail(`Could not connect to MongoDB at ${redactMongoUri(config.mongodbUri)}: ${err.message}`);
  }

  try {
    const { created } = await initializeSettings();
    console.log('\n✔ Website settings ready.');
    console.log(
      created
        ? '  Created the settings from the current website content. Edit them in the admin dashboard (Settings).'
        : '  Settings already existed and were left unchanged.',
    );
    console.log('');
  } catch (err) {
    fail(`Initialising settings failed: ${err.message}`);
  } finally {
    await disconnectDB();
  }
  return undefined;
}

run();
