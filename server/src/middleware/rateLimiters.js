import { MemoryStore, rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;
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

/** Store for enquiryLimiter, exported so tests can reset it between cases. */
export const enquiryLimiterStore = new MemoryStore();

/**
 * Strict limit for the public enquiry form (POST /api/enquiries): by default
 * 5 accepted submissions per hour per IP (ENQUIRY_RATE_LIMIT_MAX). Rejected
 * submissions (validation errors) are not counted, so a visitor fixing a typo
 * is not locked out; the general apiLimiter still caps those.
 */
export const enquiryLimiter = rateLimit({
  windowMs: ONE_HOUR,
  limit: config.rateLimits.enquiryMax,
  skipFailedRequests: true,
  store: enquiryLimiterStore,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  identifier: 'enquiries',
  message: rateLimitMessage(
    'You have sent several enquiries in a short time. Please try again later, or contact us on WhatsApp or by phone.',
  ),
});
