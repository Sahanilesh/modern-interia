import { z } from 'zod';
import { GALLERY_CATEGORY_VALUES, GALLERY_STATUSES } from '../constants/galleryCategories.js';
import { paginationShape, searchTextSchema, sortSchema, textSchema } from './common.js';

const categorySchema = z.enum(GALLERY_CATEGORY_VALUES, { error: 'Choose a valid category.' });
const statusSchema = z.enum(GALLERY_STATUSES, { error: 'Status must be draft or published.' });
const displayOrderSchema = z
  .number({ error: 'Display order must be a number.' })
  .int('Display order must be a whole number.')
  .min(0, 'Display order must be 0 or more.')
  .max(9999, 'Display order must be at most 9999.');

/**
 * Text fields of a gallery item. The image itself is never part of the JSON:
 * it arrives as the "image" file part and the server stores what Cloudinary
 * returns, so a client can never point an item at an arbitrary URL or asset.
 */
const fields = {
  title: textSchema({ label: 'Title', max: 120 }),
  description: textSchema({ label: 'Description', max: 1000, required: false, multiline: true }),
  category: categorySchema,
  location: textSchema({ label: 'Location', max: 120, required: false }),
  alt: textSchema({ label: 'Alt text', max: 200, required: false }),
  displayOrder: displayOrderSchema,
  status: statusSchema,
};

/** POST /api/admin/gallery */
export const createGalleryItemSchema = z
  .object({
    ...fields,
    description: fields.description.optional().default(''),
    location: fields.location.optional().default(''),
    alt: fields.alt.optional().default(''),
    displayOrder: fields.displayOrder.optional().default(0),
    status: fields.status.optional().default('draft'),
  })
  .strict();

/** PATCH|PUT /api/admin/gallery/:id. Every field optional; omitted fields stay unchanged. */
export const updateGalleryItemSchema = z.object(fields).partial().strict();

export const galleryStatusSchema = z.object({ status: statusSchema }).strict();
export const galleryOrderSchema = z.object({ displayOrder: displayOrderSchema }).strict();

/** GET /api/admin/gallery */
export const adminGalleryListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 12, maxLimit: 50 }),
    search: searchTextSchema.optional(),
    category: categorySchema.optional(),
    status: statusSchema.optional(),
    sort: sortSchema(['updatedAt', 'createdAt', 'title', 'displayOrder'], '-updatedAt'),
  })
  .strict();

/** GET /api/gallery */
export const publicGalleryListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 12, maxLimit: 48 }),
    category: categorySchema.optional(),
    sort: sortSchema(['displayOrder', 'publishedAt', 'title'], 'displayOrder'),
  })
  .strict();
