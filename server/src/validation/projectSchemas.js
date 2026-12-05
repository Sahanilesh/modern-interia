import { z } from 'zod';
import { PROJECT_CATEGORY_VALUES, PROJECT_LIMITS, PROJECT_STATUSES } from '../constants/projectCategories.js';
import { SLUG_PATTERN } from '../models/Project.js';
import { RESERVED_SLUGS } from '../utils/slug.js';
import { paginationShape, queryBooleanSchema, searchTextSchema, sortSchema, textSchema } from './common.js';

const categorySchema = z.enum(PROJECT_CATEGORY_VALUES, { error: 'Choose a valid category.' });
const statusSchema = z.enum(PROJECT_STATUSES, { error: 'Status must be draft or published.' });

export const slugSchema = z
  .string({ error: 'Slug must be text.' })
  .trim()
  .toLowerCase()
  .min(1, 'Slug is required.')
  .max(100, 'Slug must be at most 100 characters.')
  .regex(SLUG_PATTERN, 'Slug may only contain lowercase letters, numbers and single hyphens.')
  .refine((slug) => !RESERVED_SLUGS.has(slug), 'This slug is reserved. Please choose another.');

const altSchema = textSchema({ label: 'Alt text', max: 200, required: false }).optional().default('');
const publicIdSchema = z.string({ error: 'Image reference is invalid.' }).trim().min(1).max(300);

/**
 * Image plan sent by the admin form. The client never sends image URLs:
 *   - { source: 'existing', publicId, alt }  keep an image this project already has
 *   - { source: 'upload', alt }              cover: the file in the "coverImage" part
 *   - { source: 'upload', fileIndex, alt }   additional: the Nth file in the "images" part
 * The server resolves existing ids against THIS project only.
 */
const coverPlanSchema = z
  .discriminatedUnion(
    'source',
    [
      z.object({ source: z.literal('existing'), publicId: publicIdSchema, alt: altSchema }).strict(),
      z.object({ source: z.literal('upload'), alt: altSchema }).strict(),
    ],
    { error: 'Cover image is invalid.' },
  )
  .nullable();

const imagePlanSchema = z.discriminatedUnion(
  'source',
  [
    z.object({ source: z.literal('existing'), publicId: publicIdSchema, alt: altSchema }).strict(),
    z
      .object({
        source: z.literal('upload'),
        fileIndex: z.number().int().min(0).max(PROJECT_LIMITS.maxUploadsPerRequest - 1),
        alt: altSchema,
      })
      .strict(),
  ],
  { error: 'Image entry is invalid.' },
);

/** Fields shared by create and update (no defaults here, so updates stay partial). */
const fields = {
  title: textSchema({ label: 'Title', max: 120 }),
  slug: slugSchema,
  shortDescription: textSchema({ label: 'Short description', max: 300 }),
  description: textSchema({ label: 'Description', max: 5000, required: false, multiline: true }),
  category: categorySchema,
  location: textSchema({ label: 'Location', max: 120, required: false }),
  featured: z.boolean({ error: 'Featured must be true or false.' }),
  status: statusSchema,
  displayOrder: z
    .number({ error: 'Display order must be a number.' })
    .int('Display order must be a whole number.')
    .min(0, 'Display order must be 0 or more.')
    .max(9999, 'Display order must be at most 9999.'),
  coverImage: coverPlanSchema,
  images: z
    .array(imagePlanSchema, { error: 'Images must be a list.' })
    .max(PROJECT_LIMITS.maxImages, `A project can have at most ${PROJECT_LIMITS.maxImages} additional images.`),
};

/** POST /api/admin/projects */
export const createProjectSchema = z
  .object({
    ...fields,
    slug: fields.slug.optional(),
    description: fields.description.optional().default(''),
    location: fields.location.optional().default(''),
    featured: fields.featured.optional().default(false),
    status: fields.status.optional().default('draft'),
    displayOrder: fields.displayOrder.optional().default(0),
    coverImage: fields.coverImage.optional().default(null),
    images: fields.images.optional().default([]),
  })
  .strict();

/** PATCH /api/admin/projects/:id. Every field optional; omitted fields stay unchanged. */
export const updateProjectSchema = z.object(fields).partial().strict();

export const projectStatusSchema = z.object({ status: statusSchema }).strict();
export const projectFeaturedSchema = z.object({ featured: fields.featured }).strict();

/** GET /api/admin/projects */
export const adminProjectListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 12, maxLimit: 50 }),
    search: searchTextSchema.optional(),
    category: categorySchema.optional(),
    status: statusSchema.optional(),
    featured: queryBooleanSchema.optional(),
    sort: sortSchema(['updatedAt', 'createdAt', 'title', 'displayOrder'], '-updatedAt'),
  })
  .strict();

/** GET /api/projects */
export const publicProjectListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 9, maxLimit: 24 }),
    search: searchTextSchema.optional(),
    category: categorySchema.optional(),
    featured: queryBooleanSchema.optional(),
    sort: sortSchema(['displayOrder', 'publishedAt', 'title'], 'displayOrder'),
  })
  .strict();

/** GET /api/projects/featured */
export const featuredProjectsQuerySchema = z
  .object({
    limit: z.coerce
      .number({ error: 'Limit must be a number.' })
      .int('Limit must be a whole number.')
      .min(1, 'Limit must be at least 1.')
      .max(12, 'Limit must be at most 12.')
      .default(4),
  })
  .strict();

export const slugParamsSchema = z.object({ slug: slugSchema }).strict();
