/**
 * Gallery categories (value -> label). Must match
 * server/src/constants/galleryCategories.js; a backend test checks this.
 */
export const GALLERY_CATEGORY_OPTIONS = [
  { value: 'living', label: 'Living Spaces' },
  { value: 'bedroom', label: 'Bedrooms' },
  { value: 'kitchen', label: 'Kitchens' },
  { value: 'bathroom', label: 'Bathrooms' },
  { value: 'workspace', label: 'Workspaces' },
  { value: 'commercial', label: 'Commercial' },
];

/** Same list with an "All" option first, for filter bars. */
export const GALLERY_FILTER_OPTIONS = [{ value: 'all', label: 'All' }, ...GALLERY_CATEGORY_OPTIONS];

export const getGalleryCategoryLabel = (value) =>
  GALLERY_CATEGORY_OPTIONS.find((category) => category.value === value)?.label ?? value;

/** Upload limits shown in the admin form (the server enforces the same limits). */
export const GALLERY_IMAGE_LIMITS = {
  maxFileBytes: 5 * 1024 * 1024,
  acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
};
