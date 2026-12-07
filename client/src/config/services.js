/**
 * Service limits used by the admin form. Must match
 * server/src/constants/services.js; a backend test checks this.
 */
export const SERVICE_STATUSES = ['draft', 'published'];

export const SERVICE_LIMITS = {
  title: 80,
  slug: 100,
  shortDescription: 200,
  description: 3000,
  category: 60,
  maxFeatures: 12,
  feature: 120,
  alt: 200,
  maxDisplayOrder: 9999,
  maxFileBytes: 5 * 1024 * 1024,
};

/** Suggestions for the free-text "Category" field (shown as the small label above the title). */
export const SERVICE_CATEGORY_SUGGESTIONS = ['Residential', 'Commercial', 'Craft', 'Windows', 'Finishes', 'Construction'];
