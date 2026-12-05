/**
 * Creates the single Modern Interia administrator from environment variables.
 *
 *   npm run init-admin                    -> create the admin if none exists
 *   npm run init-admin -- --reset-password -> set the existing admin's password
 *                                            to ADMIN_PASSWORD (e.g. if forgotten)
 *
 * Reads ADMIN_EMAIL and ADMIN_PASSWORD from server/.env. Never prints the password.
 */
import { config } from '../config/env.js';
import { connectDB, disconnectDB, redactMongoUri } from '../config/db.js';
import { Admin } from '../models/Admin.js';
import { hashPassword } from '../services/passwordService.js';
import { getAdminPasswordProblems, isValidEmail, normalizeEmail } from '../utils/validators.js';

const resetPassword = process.argv.includes('--reset-password');

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exitCode = 1;
}

function readCredentials() {
  const problems = [];
  const email = config.admin.email ? normalizeEmail(config.admin.email) : undefined;
  const password = config.admin.password;

  if (!config.mongodbUri) problems.push('MONGODB_URI is not set.');
  if (!email) problems.push('ADMIN_EMAIL is not set.');
  else if (!isValidEmail(email)) problems.push('ADMIN_EMAIL is not a valid email address.');
  if (!password) problems.push('ADMIN_PASSWORD is not set.');
  else {
    const pwProblems = getAdminPasswordProblems(password);
    if (pwProblems.length) problems.push(`ADMIN_PASSWORD ${pwProblems.join(', ')}.`);
  }

  return { email, password, problems };
}

async function run() {
  const { email, password, problems } = readCredentials();
  if (problems.length) {
    return fail(`Cannot initialize admin. Fix server/.env:\n  - ${problems.join('\n  - ')}`);
  }

  try {
    await connectDB(config.mongodbUri);
  } catch (err) {
    return fail(`Could not connect to MongoDB at ${redactMongoUri(config.mongodbUri)}: ${err.message}`);
  }

  try {
    // Make sure the unique indexes (email, singleton) exist before inserting.
    await Admin.init();

    const existing = await Admin.findOne();

    if (existing && resetPassword) {
      if (existing.email !== email) {
        return fail(
          `ADMIN_EMAIL does not match the existing admin account. ` +
            `For safety, the password was not changed.`,
        );
      }
      // Set the new hash and revoke every existing session in one atomic update.
      await Admin.updateOne(
        { _id: existing._id },
        { $set: { passwordHash: await hashPassword(password) }, $inc: { tokenVersion: 1 } },
      );
      console.log(`\n✔ Password updated for admin ${existing.email}.`);
      console.log('  All existing sessions have been signed out. Remove ADMIN_PASSWORD from server/.env again.\n');
      return;
    }

    if (existing) {
      console.log(
        `\nℹ An admin account already exists (${existing.email}). No new account was created.` +
          `\n  To change its password, run: npm run init-admin -- --reset-password\n`,
      );
      return;
    }

    if (resetPassword) {
      return fail('No admin account exists yet. Run "npm run init-admin" without --reset-password first.');
    }

    await Admin.create({ email, passwordHash: await hashPassword(password) });
    console.log(`\n✔ Admin account created for ${email}.`);
    console.log('  Tip: you can now remove ADMIN_PASSWORD from server/.env.\n');
  } catch (err) {
    if (err.code === 11000) {
      return fail('An admin account already exists. Only one administrator is allowed.');
    }
    return fail(`Admin initialization failed: ${err.message}`);
  } finally {
    await disconnectDB();
  }
}

await run();
