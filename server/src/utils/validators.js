import { AppError } from './AppError.js';

// Pragmatic email check: one "@", no spaces, a dot in the domain.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MAX_EMAIL_LENGTH = 254;
export const MIN_ADMIN_PASSWORD_LENGTH = 12;
// bcrypt only uses the first 72 bytes of a password.
export const MAX_PASSWORD_BYTES = 72;

export function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

export function isValidEmail(email) {
  return typeof email === 'string' && email.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(email);
}

/**
 * Validates and normalizes the login request body.
 * Throws a 400 AppError listing every invalid field.
 */
export function validateLoginInput(body) {
  const errors = {};
  const { email, password } = body ?? {};

  if (typeof email !== 'string' || email.trim() === '') {
    errors.email = 'Email is required.';
  } else if (!isValidEmail(normalizeEmail(email))) {
    errors.email = 'Enter a valid email address.';
  }

  if (typeof password !== 'string' || password === '') {
    errors.password = 'Password is required.';
  } else if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    errors.password = 'Password is too long.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Please correct the highlighted fields.', errors);
  }

  return { email: normalizeEmail(email), password };
}

/** Rules enforced when the admin password is set by the init script. */
export function getAdminPasswordProblems(password) {
  const problems = [];
  if (password.length < MIN_ADMIN_PASSWORD_LENGTH) {
    problems.push(`must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters`);
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    problems.push(`must be at most ${MAX_PASSWORD_BYTES} bytes`);
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    problems.push('must include upper-case, lower-case and a number');
  }
  return problems;
}
