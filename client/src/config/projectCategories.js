/**
 * Project categories (value -> label). Must match
 * server/src/constants/projectCategories.js; a backend test checks this.
 */
export const PROJECT_CATEGORY_OPTIONS = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'furniture', label: 'Furniture' },
  { value: 'windows', label: 'Windows' },
  { value: 'renovation', label: 'Renovation' },
];

/** Same list with an "All" option first, for filter bars. */
export const PROJECT_FILTER_OPTIONS = [{ value: 'all', label: 'All' }, ...PROJECT_CATEGORY_OPTIONS];

export const getProjectCategoryLabel = (value) =>
  PROJECT_CATEGORY_OPTIONS.find((category) => category.value === value)?.label ?? value;

/** Upload limits shown in the admin form (the server enforces the same limits). */
export const PROJECT_IMAGE_LIMITS = {
  maxImages: 20,
  maxUploadsPerSave: 10,
  maxFileBytes: 5 * 1024 * 1024,
  acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
};
