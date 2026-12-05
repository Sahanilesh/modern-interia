import { rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const rateLimitMessage = (message) => ({ success: false, message });

/** True for /api/admin and everything below it (path is relative to the /api mount). */
export const isAdminApiPath = (req) => req.path === '/admin' || req.path.startsWith('/admin/');

/** Brute-force protection for POST /api/auth/login: 5 failed attempts per 15 min per IP. */
export const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: rateLimitMessage('Too many login attempts. Please try again in 15 minutes.'),
});

/**
 * Generous general limit for the public API (health, auth, future public
 * content endpoints). Admin routes are skipped here because they have their
 * own limiter below, so heavy dashboard use cannot exhaust the public budget
 * and vice versa.
 */
export const apiLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 300,
  skip: isAdminApiPath,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  identifier: 'api',
  message: rateLimitMessage('Too many requests. Please slow down.'),
});

/**
 * Dedicated limit for /api/admin/* (default 600 requests / 15 min per IP,
 * configurable with ADMIN_RATE_LIMIT_MAX). It runs BEFORE authentication, so
 * unauthenticated probing of admin routes is throttled too.
 */
export const adminLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: config.rateLimits.adminMax,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  identifier: 'admin',
  message: rateLimitMessage('Too many admin requests. Please wait a few minutes and try again.'),
});
