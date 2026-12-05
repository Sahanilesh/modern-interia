import { loginAdmin, resolveAdminSession, revokeAdminSessions } from '../services/authService.js';
import { getTokenMaxAgeMs } from '../services/tokenService.js';
import { clearAuthCookie, readAuthCookie, setAuthCookie } from '../utils/authCookie.js';

// Express 5 forwards rejected promises from async handlers to the error
// middleware automatically, so no try/catch or asyncHandler wrapper is needed.

/** POST /api/auth/login. The body has already been validated by loginBodySchema. */
export async function login(req, res) {
  const { admin, token } = await loginAdmin(req.body);

  setAuthCookie(res, token, getTokenMaxAgeMs(token));
  res.status(200).json({ success: true, data: { admin } });
}

export function getCurrentAdmin(req, res) {
  res.status(200).json({ success: true, data: { admin: req.admin } });
}

/**
 * POST /api/auth/logout.
 * If the request carries a still-valid session, every token issued so far is
 * revoked server-side (tokenVersion++), so a copied cookie stops working too.
 * Note: with a single admin account this signs out all devices at once.
 * The cookie is cleared in every case, so stale cookies can always be removed.
 */
export async function logout(req, res) {
  // Clear first: the Set-Cookie header survives even if revocation below fails
  // (e.g. database unavailable -> 503), so the browser is signed out regardless.
  clearAuthCookie(res);

  const token = readAuthCookie(req);
  if (token) {
    const { admin } = await resolveAdminSession(token);
    if (admin) await revokeAdminSessions(admin._id);
  }

  res.status(200).json({ success: true, message: 'Logged out.' });
}
