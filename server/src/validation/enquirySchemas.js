import { z } from 'zod';
import { ENQUIRY_LIMITS, ENQUIRY_SERVICE_VALUES, ENQUIRY_STATUSES } from '../constants/enquiry.js';
import { normalizePhone } from '../utils/phone.js';
import { isValidEmail } from '../utils/validators.js';
import { paginationShape, searchTextSchema, sortSchema, textSchema } from './common.js';

const LINK_PATTERN = /(?:https?:\/\/|www\.)/gi;

const serviceSchema = z.enum(ENQUIRY_SERVICE_VALUES, { error: 'Choose a service from the list.' });
const statusSchema = z.enum(ENQUIRY_STATUSES, { error: `Status must be one of: ${ENQUIRY_STATUSES.join(', ')}.` });

/** Accepts the common ways people type a phone number and stores one canonical form. */
const phoneSchema = z
  .string({ error: 'Please enter your phone number.' })
  .trim()
  .min(1, 'Please enter your phone number.')
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid 10-digit mobile number, or include your country code (e.g. +44 20 7946 0958).',
      });
      return z.NEVER;
    }
    return normalized;
  });

/** Optional; empty means "not given". Stored lower-case. */
const emailSchema = z
  .string({ error: 'Email must be text.' })
  .trim()
  .max(ENQUIRY_LIMITS.email, 'Email address is too long.')
  .refine((value) => !value || isValidEmail(value), 'Enter a valid email address.')
  .transform((value) => value.toLowerCase());

const customerNameSchema = textSchema({ label: 'Full name', max: ENQUIRY_LIMITS.customerName }).refine(
  (value) => value.length >= 2,
  'Name must be at least 2 characters.',
);

const messageSchema = textSchema({ label: 'Message', max: ENQUIRY_LIMITS.message, multiline: true })
  .refine(
    (value) => value.length >= ENQUIRY_LIMITS.messageMin,
    `Please write at least ${ENQUIRY_LIMITS.messageMin} characters about your requirements.`,
  )
  .refine(
    (value) => (value.match(LINK_PATTERN) ?? []).length <= ENQUIRY_LIMITS.maxLinks,
    'Please remove some of the links from your message.',
  );

/**
 * POST /api/enquiries (public).
 * Strict: unknown keys (e.g. status, adminNotes, source) are rejected, so a
 * visitor can never set internal fields.
 * `website` is the honeypot: a hidden field real visitors never see or fill.
 */
export const createEnquirySchema = z
  .object({
    customerName: customerNameSchema,
    phone: phoneSchema,
    email: emailSchema.optional().default(''),
    service: serviceSchema,
    location: textSchema({ label: 'Project location', max: ENQUIRY_LIMITS.location }),
    message: messageSchema,
    website: z.string().max(500).optional(),
  })
  .strict();

const versionSchema = z
  .number({ error: 'Version must be a number.' })
  .int('Version must be a whole number.')
  .min(0, 'Version must be 0 or more.');

/** PATCH /api/admin/enquiries/:id/status. `version` (optional) rejects stale changes with 409. */
export const enquiryStatusSchema = z.object({ status: statusSchema, version: versionSchema.optional() }).strict();

/** PATCH /api/admin/enquiries/:id/notes. `version` is required so one tab cannot silently overwrite another's notes. */
export const enquiryNotesSchema = z
  .object({
    adminNotes: textSchema({ label: 'Notes', max: ENQUIRY_LIMITS.adminNotes, required: false, multiline: true }),
    version: versionSchema,
  })
  .strict();

const dateTimeSchema = z.iso
  .datetime({ offset: true, error: 'Use a valid date and time (ISO 8601).' })
  .transform((value) => new Date(value));

/** GET /api/admin/enquiries */
export const adminEnquiryListQuerySchema = z
  .object({
    ...paginationShape({ defaultLimit: 20, maxLimit: 50 }),
    search: searchTextSchema.optional(),
    status: statusSchema.optional(),
    service: serviceSchema.optional(),
    // Inclusive range. The dashboard sends the start / end of the chosen local days.
    from: dateTimeSchema.optional(),
    to: dateTimeSchema.optional(),
    sort: sortSchema(['createdAt', 'updatedAt', 'customerName'], '-createdAt'),
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'The start date must be on or before the end date.',
    path: ['to'],
  });
