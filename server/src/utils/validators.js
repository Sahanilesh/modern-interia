// Shared validation rules. Request bodies are validated with zod schemas in
// src/validation/ (via middleware/validate.js); these helpers hold the rules
// those schemas and the init-admin script both rely on.

// Pragmatic email check: one "@", no spaces, a dot in the domain.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
