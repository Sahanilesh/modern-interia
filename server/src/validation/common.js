import mongoose from 'mongoose';
import { z } from 'zod';

/**
 * Shared building blocks for request validation (zod v4).
 *
 * Rules for every Phase 3+ schema:
 *  - Use `.strict()` objects for params and query, so unknown keys are rejected
 *    instead of silently reaching a database query.
 *  - Never spread a validated query into a Mongo filter. Build the filter
 *    field by field from known, typed values (see buildFilter examples in
 *    future modules), and use `sortSchema` for ordering.
 *  - Strings are trimmed and length-limited; numbers are coerced and bounded.
 */

/** A MongoDB ObjectId as a 24-character hex string. */
export const objectIdSchema = z
  .string({ error: 'A valid id is required.' })
  .trim()
  .refine((value) => /^[a-f\d]{24}$/i.test(value) && mongoose.isValidObjectId(value), 'Invalid id.');

/** Route params for /:id routes. */
export const idParamsSchema = z.object({ id: objectIdSchema }).strict();

/** Trimmed, length-limited free text, e.g. a search box. Empty input becomes undefined. */
export const searchTextSchema = z
  .string()
  .trim()
  .max(100, 'Search text must be at most 100 characters.')
  .transform((value) => value || undefined);

/**
 * page/limit query values with safe bounds, e.g. ?page=2&limit=20.
 * Returns a zod shape to spread into a strict query object.
 */
export function paginationShape({ defaultLimit = 20, maxLimit = 50 } = {}) {
  return {
    page: z.coerce
      .number({ error: 'Page must be a number.' })
      .int('Page must be a whole number.')
      .min(1, 'Page must be at least 1.')
      .max(10_000, 'Page is too large.')
      .default(1),
    limit: z.coerce
      .number({ error: 'Limit must be a number.' })
      .int('Limit must be a whole number.')
      .min(1, 'Limit must be at least 1.')
      .max(maxLimit, `Limit must be at most ${maxLimit}.`)
      .default(defaultLimit),
  };
}

/**
 * ?sort=field or ?sort=-field, restricted to an allow-list, converted to a
 * Mongoose sort object ({ field: 1 | -1 }).
 *   sortSchema(['createdAt', 'title'], '-createdAt')
 */
export function sortSchema(allowedFields, defaultSort) {
  const allowed = new Set(allowedFields);
  return z
    .string()
    .trim()
    .default(defaultSort)
    .refine((value) => allowed.has(value.replace(/^-/, '')), {
      message: `Sort must be one of: ${allowedFields.join(', ')} (prefix with - for descending).`,
    })
    .transform((value) => (value.startsWith('-') ? { [value.slice(1)]: -1 } : { [value]: 1 }));
}

/** Query string booleans: "true"/"false" only (z.coerce.boolean treats "false" as true). */
export const queryBooleanSchema = z.enum(['true', 'false'], { error: 'Must be true or false.' }).transform((v) => v === 'true');
