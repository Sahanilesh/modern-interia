import mongoose from 'mongoose';
import { Admin } from '../models/Admin.js';
import { AppError } from '../utils/AppError.js';
import { getDummyHash, verifyPassword } from './passwordService.js';
import { signAdminToken, verifyAdminToken } from './tokenService.js';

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

  return { admin, token: signAdminToken(admin.id, admin.tokenVersion ?? 0) };
}

/**
 * Resolves a session token to its admin.
 * Returns { admin } on success, or { reason } when the token must be rejected:
 *   'invalid'  - bad signature, expired, wrong issuer/audience
 *   'revoked'  - token predates a logout or password reset (tokenVersion mismatch),
 *                was issued before token versions existed, or the admin no longer exists
 */
export async function resolveAdminSession(token) {
  let payload;
  try {
    payload = verifyAdminToken(token);
  } catch {
    return { reason: 'invalid' };
  }

  // Tokens without an integer `tv` claim (issued before token versioning) are
  // rejected: the admin simply signs in once more.
  if (
    payload.role !== 'admin' ||
    !Number.isInteger(payload.tv) ||
    !mongoose.isValidObjectId(payload.sub)
  ) {
    return { reason: 'revoked' };
  }

  const admin = await Admin.findById(payload.sub);
  if (!admin || (admin.tokenVersion ?? 0) !== payload.tv) {
    return { reason: 'revoked' };
  }

  return { admin, payload };
}

/**
 * Invalidates every session token issued so far for this admin by atomically
 * incrementing tokenVersion. Used on logout and password reset.
 */
export async function revokeAdminSessions(adminId) {
  await Admin.updateOne({ _id: adminId }, { $inc: { tokenVersion: 1 } });
}
