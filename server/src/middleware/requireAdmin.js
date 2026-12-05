import { resolveAdminSession } from '../services/authService.js';
import { AppError } from '../utils/AppError.js';
import { clearAuthCookie, readAuthCookie } from '../utils/authCookie.js';

const MESSAGES = {
  invalid: 'Your session has expired. Please log in again.',
  revoked: 'Your session has ended. Please log in again.',
};

/**
 * Protects admin-only routes. Requires a valid JWT in the HTTP-only cookie,
 * that the admin still exists, AND that the token's version matches the
 * admin's current tokenVersion (so logged-out / pre-reset tokens are refused).
 * Sets req.admin on success.
 */
export async function requireAdmin(req, res, next) {
  const token = readAuthCookie(req);
  if (!token) {
    throw new AppError(401, 'Authentication required.');
  }

  const { admin, reason } = await resolveAdminSession(token);
  if (!admin) {
    clearAuthCookie(res);
    throw new AppError(401, MESSAGES[reason]);
  }

  req.admin = admin;
  next();
}
