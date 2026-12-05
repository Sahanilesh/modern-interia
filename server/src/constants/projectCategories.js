/**
 * Allowed project categories (value -> label).
 * Must match client/src/config/projectCategories.js. A test checks that they match.
 */
export const PROJECT_CATEGORIES = Object.freeze([
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'furniture', label: 'Furniture' },
  { value: 'windows', label: 'Windows' },
  { value: 'renovation', label: 'Renovation' },
]);

export const PROJECT_CATEGORY_VALUES = Object.freeze(PROJECT_CATEGORIES.map((c) => c.value));

export const PROJECT_STATUSES = Object.freeze(['draft', 'published']);

/** Limits shared by validation, upload handling and the model. */
export const PROJECT_LIMITS = Object.freeze({
  maxImages: 20, // additional images per project (cover not included)
  maxUploadsPerRequest: 10, // additional images uploaded in one save
  maxFileBytes: 5 * 1024 * 1024, // 5 MB per image
});
