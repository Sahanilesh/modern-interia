/**
 * Testimonial limits used by the admin form. Must match
 * server/src/constants/testimonials.js; a backend test checks this.
 */
export const TESTIMONIAL_STATUSES = ['draft', 'published'];

export const TESTIMONIAL_LIMITS = {
  customerName: 80,
  designation: 80,
  reviewMin: 10,
  review: 1000,
  projectType: 80,
  location: 120,
  minRating: 1,
  maxRating: 5,
  maxDisplayOrder: 9999,
};

/** Rating filter options, highest first (the URL keeps the plain number). */
export const TESTIMONIAL_RATING_OPTIONS = [5, 4, 3, 2, 1].map((value) => ({
  value: String(value),
  label: `${value} star${value === 1 ? '' : 's'}`,
}));

/** Suggestions for the free-text "Project type" field (any text is allowed). */
export const PROJECT_TYPE_SUGGESTIONS = [
  'Home interiors',
  'Office interiors',
  'Commercial interiors',
  'Modular kitchen',
  'Custom furniture',
  'False ceiling',
  'Windows',
  'Renovation',
];
