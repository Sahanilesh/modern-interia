/**
 * Creates the initial nine services in MongoDB from the content the website
 * showed before Phase 3F (src/data/initialServices.js).
 *
 *   npm run seed-services                -> create missing services as DRAFTS
 *   npm run seed-services -- --publish   -> create missing services as PUBLISHED
 *
 * Safe to run more than once: a service whose slug already exists is never
 * changed or overwritten (admin edits are kept), and nothing is deleted.
 * Reads MONGODB_URI from server/.env. Never prints credentials.
 */
import { config } from '../config/env.js';
import { connectDB, disconnectDB, redactMongoUri } from '../config/db.js';
import { seedInitialServices } from '../services/serviceService.js';

const publish = process.argv.includes('--publish');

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
    const { created, skipped } = await seedInitialServices({ publish });
    const state = publish ? 'published' : 'drafts';
    console.log(`\n✔ Services seed finished.`);
    console.log(`  Created ${created.length} service(s) as ${state}${created.length ? `: ${created.join(', ')}` : '.'}`);
    console.log(
      `  Left unchanged ${skipped.length} existing service(s)${skipped.length ? `: ${skipped.join(', ')}` : '.'}`,
    );
    if (created.length && !publish) {
      console.log('  Drafts are not shown on the website. Review and publish them in the admin dashboard (Services).');
    }
    console.log('');
  } catch (err) {
    fail(`Seeding failed: ${err.message}`);
  } finally {
    await disconnectDB();
  }
  return undefined;
}

run();
