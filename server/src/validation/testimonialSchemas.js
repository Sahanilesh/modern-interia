import { z } from 'zod';
import { TESTIMONIAL_LIMITS as L, TESTIMONIAL_STATUSES } from '../constants/testimonials.js';
import { paginationShape, queryBooleanSchema, searchTextSchema, sortSchema, textSchema } from './common.js';

const statusSchema = z.enum(TESTIMONIAL_STATUSES, { error: 'Status must be draft or published.' });
const featuredSchema = z.boolean({ error: 'Featured must be true or false.' });
const ratingSchema = z
  .number({ error: 'Rating must be a number from 1 to 5.' })
  .int('Rating must be a whole number.')
  .min(L.minRating, `Rating must be from ${L.minRating} to ${L.maxRating}.`)
  .max(L.maxRating, `Rating must be from ${L.minRating} to ${L.maxRating}.`);
const displayOrderSchema = z
  .number({ error: 'Display order must be a number.' })
  .int('Display order must be a whole number.')
  .min(0, 'Display order must be 0 or more.')
  .max(L.maxDisplayOrder, `Display order must be at most ${L.maxDisplayOrder}.`);

// The review is multiline plain text: HTML and control characters are removed
// (see sanitizeText), THEN the minimum length is checked, so "<b></b>" or
// whitespace can never count as a review.
const reviewSchema = textSchema({ label: 'Review', max: L.review, multiline: true }).pipe(
  z.string().min(L.reviewMin, `Review must be at least ${L.reviewMin} characters.`),
);

const fields = {
  customerName: textSchema({ label: 'Customer name', max: L.customerName }),
  designation: textSchema({ label: 'Designation', max: L.designation, required: false }),
  review: reviewSchema,
  rating: ratingSchema,
  projectType: textSchema({ label: 'Project type', max: L.projectType, required: false }),
  location: textSchema({ label: 'Location', max: L.location, required: false }),
  status: statusSchema,
  featured: featuredSchema,
  displayOrder: displayOrderSchema,
  permissionConfirmed: z.boolean({ error: 'Permission confirmation must be true or false.' }),
};

/** POST /api/admin/testimonials. New testimonials are drafts unless "published" is sent explicitly. */
export const createTestimonialSchema = z
  .object({
    ...fields,
    designation: fields.designation.optional().default(''),
    projectType: fields.projectType.optional().default(''),
    location: fields.location.optional().default(''),
    status: fields.status.optional().default('draft'),
    featured: fields.featured.optional().default(false),
    displayOrder: fields.displayOrder.optional().default(0),
    permissionConfirmed: fields.permissionConfirmed.optional().default(false),
  })
  .strict();

/** PATCH /api/admin/testimonials/:id. Partial: omitted fields stay unchanged; an empty body is rejected. */
export const updateTestimonialSchema = z
  .object(fields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update.' });

export const testimonialStatusSchema = z.object({ status: statusSchema }).strict();
export const testimonialFeaturedSchema = z.object({ featured: featuredSchema }).strict();
export const testimonialOrderSchema = z.object({ displayOrder: displayOrderSchema }).strict();

/** GET /api/admin/testimonials */
export const adminTestimonialListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 12, maxLimit: 50 }),
    search: searchTextSchema.optional(),
    status: statusSchema.optional(),
    rating: z.coerce.number({ error: 'Rating must be a number from 1 to 5.' }).pipe(ratingSchema).optional(),
    featured: queryBooleanSchema.optional(),
    sort: sortSchema(['updatedAt', 'createdAt', 'customerName', 'rating', 'displayOrder'], '-updatedAt'),
  })
  .strict();

/** GET /api/testimonials */
export const publicTestimonialListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 6, maxLimit: 24 }),
    featured: queryBooleanSchema.optional(),
  })
  .strict();
