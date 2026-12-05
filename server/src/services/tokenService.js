import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

const ALGORITHM = 'HS256';
const ISSUER = 'modern-interia-api';
const AUDIENCE = 'modern-interia-admin';

/**
 * Signs an admin session token.
 * `tokenVersion` is stored as the `tv` claim so the token can be revoked later
 * by incrementing Admin.tokenVersion (see requireAdmin).
 */
export function signAdminToken(adminId, tokenVersion = 0) {
  return jwt.sign({ role: 'admin', tv: tokenVersion }, config.jwtSecret, {
    algorithm: ALGORITHM,
    subject: String(adminId),
    expiresIn: config.jwtExpiresIn,
    issuer: ISSUER,
    audience: AUDIENCE,
  });
}

/** Returns the decoded payload, or throws if the token is invalid/expired. */
export function verifyAdminToken(token) {
  return jwt.verify(token, config.jwtSecret, {
    algorithms: [ALGORITHM],
    issuer: ISSUER,
    audience: AUDIENCE,
  });
}

/** Cookie lifetime in ms, derived from the token itself so they never drift apart. */
export function getTokenMaxAgeMs(token) {
  const { exp, iat } = jwt.decode(token);
  return (exp - iat) * 1000;
}
