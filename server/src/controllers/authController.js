import { loginAdmin } from '../services/authService.js';
import { getTokenMaxAgeMs } from '../services/tokenService.js';
import { clearAuthCookie, setAuthCookie } from '../utils/authCookie.js';
import { validateLoginInput } from '../utils/validators.js';

// Express 5 forwards rejected promises from async handlers to the error
// middleware automatically, so no try/catch or asyncHandler wrapper is needed.

export async function login(req, res) {
  const credentials = validateLoginInput(req.body);
  const { admin, token } = await loginAdmin(credentials);

  setAuthCookie(res, token, getTokenMaxAgeMs(token));
  res.status(200).json({ success: true, data: { admin } });
}

export function getCurrentAdmin(req, res) {
  res.status(200).json({ success: true, data: { admin: req.admin } });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(200).json({ success: true, message: 'Logged out.' });
}
