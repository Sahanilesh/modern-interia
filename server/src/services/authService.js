import { Admin } from '../models/Admin.js';
import { AppError } from '../utils/AppError.js';
import { getDummyHash, verifyPassword } from './passwordService.js';
import { signAdminToken } from './tokenService.js';

const INVALID_CREDENTIALS = 'Invalid email or password.';

/**
 * Verifies admin credentials and returns { admin, token }.
 * Uses one generic error message so attackers cannot tell whether an email exists.
 */
export async function loginAdmin({ email, password }) {
  const admin = await Admin.findOne({ email }).select('+passwordHash');

  const hashToCheck = admin?.passwordHash ?? (await getDummyHash());
  const passwordMatches = await verifyPassword(password, hashToCheck);

  if (!admin || !passwordMatches) {
    throw new AppError(401, INVALID_CREDENTIALS);
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  return { admin, token: signAdminToken(admin.id) };
}
