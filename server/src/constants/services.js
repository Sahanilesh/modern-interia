/**
 * Service options and limits.
 * Must match client/src/config/services.js; a backend test checks this.
 */
export const SERVICE_STATUSES = Object.freeze(['draft', 'published']);

export const SERVICE_LIMITS = Object.freeze({
  title: 80,
  slug: 100,
  shortDescription: 200,
  description: 3000,
  category: 60,
  maxFeatures: 12,
  feature: 120,
  alt: 200,
  maxDisplayOrder: 9999,
  maxFileBytes: 5 * 1024 * 1024, // 5 MB, same as projects and gallery
});
