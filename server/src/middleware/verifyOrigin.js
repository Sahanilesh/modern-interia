import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence for cookie-based auth.
 *
 * Browsers always attach an Origin header to cross-origin POST/PUT/PATCH/DELETE
 * requests. If a state-changing request comes from a browser on a different
 * origin than our frontend, reject it, even if the browser would have sent the
 * auth cookie. Requests with no Origin header (curl, server-to-server) carry no
 * browser cookies by accident, so they are allowed.
 */
export function verifyOrigin(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  if (origin && !config.clientUrls.includes(origin)) {
    throw new AppError(403, 'Request origin not allowed.');
  }
  next();
}
