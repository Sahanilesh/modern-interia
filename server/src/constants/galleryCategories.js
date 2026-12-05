/**
 * Allowed gallery categories (value -> label). These are the categories the
 * public Gallery page already used before Phase 3C.
 * Must match client/src/config/galleryCategories.js. A test checks that they match.
 */
export const GALLERY_CATEGORIES = Object.freeze([
  { value: 'living', label: 'Living Spaces' },
  { value: 'bedroom', label: 'Bedrooms' },
  { value: 'kitchen', label: 'Kitchens' },
  { value: 'bathroom', label: 'Bathrooms' },
  { value: 'workspace', label: 'Workspaces' },
  { value: 'commercial', label: 'Commercial' },
]);

export const GALLERY_CATEGORY_VALUES = Object.freeze(GALLERY_CATEGORIES.map((c) => c.value));

export const GALLERY_STATUSES = Object.freeze(['draft', 'published']);

/** Same file limits as projects: one image per gallery item. */
export const GALLERY_LIMITS = Object.freeze({
  maxFileBytes: 5 * 1024 * 1024, // 5 MB
});
