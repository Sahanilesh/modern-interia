import { z } from 'zod';
import { SERVICE_LIMITS as L, SERVICE_STATUSES } from '../constants/services.js';
import { paginationShape, queryBooleanSchema, searchTextSchema, sortSchema, textSchema } from './common.js';
import { slugSchema } from './projectSchemas.js';

const statusSchema = z.enum(SERVICE_STATUSES, { error: 'Status must be draft or published.' });
const featuredSchema = z.boolean({ error: 'Featured must be true or false.' });
const displayOrderSchema = z
  .number({ error: 'Display order must be a number.' })
  .int('Display order must be a whole number.')
  .min(0, 'Display order must be 0 or more.')
  .max(L.maxDisplayOrder, `Display order must be at most ${L.maxDisplayOrder}.`);

/**
 * Features ("scope of work" bullet points): each one sanitized, blank lines
 * dropped, exact duplicates (ignoring case) removed, then the count limit applied.
 */
const featuresSchema = z
  .array(textSchema({ label: 'Each feature', max: L.feature, required: false }), { error: 'Features must be a list.' })
  .max(50, 'Too many features.')
  .transform((list) => {
    const seen = new Set();
    return list.filter((item) => {
      const key = item.toLowerCase();
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  })
  .pipe(z.array(z.string()).max(L.maxFeatures, `List at most ${L.maxFeatures} features.`));

/**
 * Fields sent in the "data" JSON part (or as plain JSON). The image itself is
 * never part of the JSON: it arrives as the "image" file part and the server
 * stores what Cloudinary returns, so a client can never point a service at an
 * arbitrary URL or someone else's asset.
 *   coverImageAlt     alt text for the cover image (kept with the image)
 *   removeCoverImage  true removes the current cover image
 */
const fields = {
  title: textSchema({ label: 'Title', max: L.title }),
  slug: slugSchema,
  shortDescription: textSchema({ label: 'Short description', max: L.shortDescription }),
  description: textSchema({ label: 'Description', max: L.description, required: false, multiline: true }),
  category: textSchema({ label: 'Category', max: L.category, required: false }),
  features: featuresSchema,
  coverImageAlt: textSchema({ label: 'Alt text', max: L.alt, required: false }),
  removeCoverImage: z.boolean({ error: 'removeCoverImage must be true or false.' }),
  status: statusSchema,
  featured: featuredSchema,
  displayOrder: displayOrderSchema,
};

/** POST /api/admin/services. New services are drafts unless "published" is sent explicitly. */
export const createServiceSchema = z
  .object({
    ...fields,
    slug: fields.slug.optional(),
    description: fields.description.optional().default(''),
    category: fields.category.optional().default(''),
    features: fields.features.optional().default([]),
    coverImageAlt: fields.coverImageAlt.optional().default(''),
    status: fields.status.optional().default('draft'),
    featured: fields.featured.optional().default(false),
    displayOrder: fields.displayOrder.optional().default(0),
  })
  .omit({ removeCoverImage: true })
  .strict();

/** PATCH /api/admin/services/:id. Partial: omitted fields stay unchanged. */
export const updateServiceSchema = z.object(fields).partial().strict();

export const serviceStatusSchema = z.object({ status: statusSchema }).strict();
export const serviceFeaturedSchema = z.object({ featured: featuredSchema }).strict();
export const serviceOrderSchema = z.object({ displayOrder: displayOrderSchema }).strict();

/** GET /api/admin/services */
export const adminServiceListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 12, maxLimit: 50 }),
    search: searchTextSchema.optional(),
    status: statusSchema.optional(),
    featured: queryBooleanSchema.optional(),
    sort: sortSchema(['displayOrder', 'title', 'updatedAt', 'createdAt'], 'displayOrder'),
  })
  .strict();

/** GET /api/services (all published services; the list is small, so no pagination). */
export const publicServiceListQuerySchema = z
  .object({
    featured: queryBooleanSchema.optional(),
  })
  .strict();
