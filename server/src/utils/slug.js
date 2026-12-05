/** Slugs that would clash with fixed routes such as /api/projects/featured. */
export const RESERVED_SLUGS = new Set(['featured', 'new', 'edit']);

const MAX_SLUG_LENGTH = 90; // leaves room for a "-123" suffix within the model's 100

/**
 * Turns text into a URL-friendly slug:
 *   "Kōji's  Kitchen & Dining!" -> "kojis-kitchen-dining"
 * Returns '' if nothing usable remains (e.g. only symbols).
 */
export function slugify(text) {
  return String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, '');
}

/** Escapes a string for safe use inside a RegExp. */
export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
