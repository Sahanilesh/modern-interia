import { config } from '../config/env.js';

const baseOptions = () => ({
  httpOnly: true, // JavaScript in the browser can never read the token.
  secure: config.cookie.secure,
  sameSite: config.cookie.sameSite,
  path: '/api',
});

export function setAuthCookie(res, token, maxAgeMs) {
  res.cookie(config.cookie.name, token, { ...baseOptions(), maxAge: maxAgeMs });
}

export function clearAuthCookie(res) {
  // Options (except maxAge/expires) must match those used when setting it.
  res.clearCookie(config.cookie.name, baseOptions());
}

export function readAuthCookie(req) {
  return req.cookies?.[config.cookie.name];
}
