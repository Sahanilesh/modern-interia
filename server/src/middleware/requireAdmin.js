import { Admin } from '../models/Admin.js';
import { verifyAdminToken } from '../services/tokenService.js';
import { AppError } from '../utils/AppError.js';
import { clearAuthCookie, readAuthCookie } from '../utils/authCookie.js';

/**
 * Protects admin-only routes. Requires a valid JWT in the HTTP-only cookie AND
 * that the admin still exists in the database. Sets req.admin on success.
 */
export async function requireAdmin(req, res, next) {
  const token = readAuthCookie(req);
  if (!token) {
    throw new AppError(401, 'Authentication required.');
  }

  let payload;
  try {
    payload = verifyAdminToken(token);
  } catch {
    clearAuthCookie(res);
    throw new AppError(401, 'Your session has expired. Please log in again.');
  }

  const admin = payload.role === 'admin' ? await Admin.findById(payload.sub) : null;
  if (!admin) {
    clearAuthCookie(res);
    throw new AppError(401, 'Authentication required.');
  }

  req.admin = admin;
  next();
}
