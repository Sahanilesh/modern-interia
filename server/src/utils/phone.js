/**
 * Phone number normalisation for enquiries.
 *
 * Accepted (spaces, dashes, dots and brackets are ignored):
 *   - Indian mobile numbers: 98765 43210, 098765 43210, 91 98765 43210, +91 98765 43210
 *     -> stored as +919876543210
 *   - International numbers written with a leading +: +44 20 7946 0958 (8-15 digits)
 *     -> stored as +442079460958
 * Anything else is rejected (returns null).
 *
 * Must match client/src/config/enquiry.js (normalizePhone). A test checks both.
 */
export function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  const compact = value.trim().replace(/[\s\-().]/g, '');
  if (compact.length > 20) return null;

  const indian = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(compact);
  if (indian) return `+91${indian[1]}`;

  if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact;
  return null;
}
