/**
 * Testimonial options and limits.
 * Must match client/src/config/testimonials.js; a backend test checks this.
 */
export const TESTIMONIAL_STATUSES = Object.freeze(['draft', 'published']);

export const TESTIMONIAL_LIMITS = Object.freeze({
  customerName: 80,
  designation: 80,
  reviewMin: 10,
  review: 1000,
  projectType: 80,
  location: 120,
  minRating: 1,
  maxRating: 5,
  maxDisplayOrder: 9999,
});
