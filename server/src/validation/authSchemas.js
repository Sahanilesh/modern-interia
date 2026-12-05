import { z } from 'zod';
import { EMAIL_PATTERN, MAX_EMAIL_LENGTH, MAX_PASSWORD_BYTES } from '../utils/validators.js';

/**
 * POST /api/auth/login body. Messages match the original hand-written
 * validator, so the admin login form shows the same field errors as before.
 * Unknown keys are stripped. Non-string values (e.g. { "$ne": null }) are rejected.
 */
export const loginBodySchema = z.object({
  email: z
    .string({ error: 'Email is required.' })
    .trim()
    .min(1, 'Email is required.')
    .toLowerCase()
    .max(MAX_EMAIL_LENGTH, 'Enter a valid email address.')
    .regex(EMAIL_PATTERN, 'Enter a valid email address.'),
  password: z
    .string({ error: 'Password is required.' })
    .min(1, 'Password is required.')
    .refine((value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES, 'Password is too long.'),
});
