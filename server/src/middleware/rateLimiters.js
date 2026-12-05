import { rateLimit } from 'express-rate-limit';

const rateLimitMessage = (message) => ({ success: false, message });

/** Brute-force protection for POST /api/auth/login: 5 failed attempts per 15 min per IP. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: rateLimitMessage('Too many login attempts. Please try again in 15 minutes.'),
});

/** Generous general limit for the whole API to blunt abuse. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: rateLimitMessage('Too many requests. Please slow down.'),
});
