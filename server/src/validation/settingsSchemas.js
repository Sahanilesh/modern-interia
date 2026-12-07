import { z } from 'zod';
import { DAYS_OF_WEEK, SETTINGS_SECTION_PATHS, SETTINGS_LIMITS as L, SOCIAL_PLATFORMS } from '../constants/settings.js';
import { normalizePhone } from '../utils/phone.js';
import { isValidEmail } from '../utils/validators.js';
import { textSchema } from './common.js';

/*
 * Website settings validation. Every section schema is strict (unknown fields
 * are rejected) and partial: only the fields sent are changed. All text is
 * sanitized (HTML tags and control characters removed) by textSchema.
 */

const required = (label, max, multiline = false) => textSchema({ label, max, multiline });
const optional = (label, max, multiline = false) => textSchema({ label, max, multiline, required: false });
const flag = (label) => z.boolean({ error: `${label} must be true or false.` });

/** Phone numbers are stored as typed (for display); they must normalise to a valid number. */
const phoneSchema = (label, { allowEmpty = false } = {}) =>
  optional(label, 30).refine(
    (value) => (allowEmpty && value === '') || normalizePhone(value) !== null,
    `${label}: enter a 10-digit Indian mobile number, or an international number starting with + (e.g. +44 20 7946 0958).`,
  );

const emailSchema = z
  .string({ error: 'Business email is required.' })
  .trim()
  .toLowerCase()
  .max(L.email, `Business email must be at most ${L.email} characters.`)
  .refine((value) => isValidEmail(value), 'Enter a valid email address.');

/** Characters never allowed in links (no spaces, quotes, angle brackets or backslashes). */
const UNSAFE_LINK_CHARS = /[\s<>"'`\\]/;

/** A page of this website ("/contact", "/services#modular-kitchens") or a full http(s) URL. */
export function isSafeLink(value) {
  if (UNSAFE_LINK_CHARS.test(value)) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && Boolean(url.hostname);
  } catch {
    return false;
  }
}

const linkSchema = (label, { allowEmpty = false } = {}) =>
  z
    .string({ error: `${label} must be text.` })
    .trim()
    .max(L.link, `${label} must be at most ${L.link} characters.`)
    .refine((value) => (allowEmpty && value === '') || isSafeLink(value), {
      message: `${label} must be a page of this website starting with / (e.g. /contact) or a full https:// link.`,
    });

/** '' (not set) or an https link on the platform's own website. */
const socialUrlSchema = (field) => {
  const { label, hosts } = SOCIAL_PLATFORMS[field];
  return z
    .string({ error: `${label} link must be text.` })
    .trim()
    .max(L.url, `${label} link must be at most ${L.url} characters.`)
    .refine((value) => {
      if (value === '') return true;
      if (UNSAFE_LINK_CHARS.test(value)) return false;
      try {
        const url = new URL(value);
        const host = url.hostname.toLowerCase();
        return url.protocol === 'https:' && !url.username && !url.password && hosts.some((h) => host === h || host.endsWith(`.${h}`));
      } catch {
        return false;
      }
    }, `Enter your ${label} page as an https:// link on ${hosts[0]} (or leave it empty).`);
};

const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const timeSchema = z.string({ error: 'Time must be text.' }).trim().refine((v) => v === '' || TIME.test(v), 'Use a 24-hour time such as 09:30.');

const daySchema = z
  .object({
    day: z.enum(DAYS_OF_WEEK, { error: 'Unknown day.' }),
    isOpen: flag('Open'),
    opensAt: timeSchema.default(''),
    closesAt: timeSchema.default(''),
    note: optional('Note', L.dayNote).default(''),
  })
  .strict()
  .superRefine((day, ctx) => {
    if (!day.isOpen) return;
    if (!day.opensAt) ctx.addIssue({ code: 'custom', path: ['opensAt'], message: 'Enter the opening time.' });
    if (!day.closesAt) ctx.addIssue({ code: 'custom', path: ['closesAt'], message: 'Enter the closing time.' });
    if (day.opensAt && day.closesAt && day.closesAt <= day.opensAt) {
      ctx.addIssue({ code: 'custom', path: ['closesAt'], message: 'Closing time must be after the opening time.' });
    }
  })
  .transform((day) => (day.isOpen ? day : { ...day, opensAt: '', closesAt: '' }));

const imageAlt = (label) => optional(label, L.alt);

/** Body schema for each section (keys are section names, not URL segments). */
export const SECTION_SCHEMAS = Object.freeze({
  business: z
    .object({
      businessName: required('Business name', L.businessName),
      tagline: required('Tagline', L.tagline),
      shortDescription: required('Short description', L.shortDescription),
      businessEmail: emailSchema,
      primaryPhone: phoneSchema('Primary phone'),
      whatsappNumber: phoneSchema('WhatsApp number'),
      alternatePhone: phoneSchema('Alternate phone', { allowEmpty: true }),
      businessAddress: optional('Address', L.address),
      city: required('City', L.place),
      state: required('State', L.place),
      country: required('Country', L.place),
      postalCode: optional('Postal code', L.postalCode).refine((v) => v === '' || /^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/.test(v), 'Enter a valid postal code.'),
    })
    .partial()
    .strict(),

  homepage: z
    .object({
      heroHeading: required('Hero heading', L.heroHeading),
      heroSubheading: optional('Hero subheading', L.heroSubheading),
      heroDescription: required('Hero description', L.heroDescription),
      primaryButtonText: required('Primary button text', L.buttonText),
      primaryButtonLink: linkSchema('Primary button link'),
      secondaryButtonText: optional('Secondary button text', L.buttonText),
      secondaryButtonLink: linkSchema('Secondary button link', { allowEmpty: true }),
      heroImageAlt: imageAlt('Hero image alt text'),
      removeHeroImage: flag('Remove hero image'),
    })
    .partial()
    .strict(),

  about: z
    .object({
      aboutHeading: required('About heading', L.aboutHeading),
      aboutSubheading: optional('About subheading', L.aboutSubheading),
      aboutDescription: required('About description', L.aboutDescription, true),
      experienceText: optional('Experience text', L.experienceText),
      aboutImageAlt: imageAlt('About image alt text'),
      removeAboutImage: flag('Remove about image'),
    })
    .partial()
    .strict(),

  social: z.object(Object.fromEntries(Object.keys(SOCIAL_PLATFORMS).map((field) => [field, socialUrlSchema(field)]))).partial().strict(),

  hours: z
    .object({
      showOnWebsite: flag('Show business hours'),
      days: z
        .array(daySchema, { error: 'Days must be a list.' })
        .length(DAYS_OF_WEEK.length, 'Send all seven days.')
        .refine((days) => days.every((d, i) => d.day === DAYS_OF_WEEK[i]), 'Days must be listed from Monday to Sunday.'),
    })
    .partial()
    .strict(),

  footer: z
    .object({
      footerDescription: required('Footer description', L.footerDescription),
      copyrightText: required('Copyright text', L.copyrightText),
      footerCTAHeading: required('Call-to-action heading', L.ctaHeading),
      footerCTADescription: required('Call-to-action description', L.ctaDescription),
    })
    .partial()
    .strict(),

  seo: z
    .object({
      defaultMetaTitle: required('Default page title', L.metaTitle),
      defaultMetaDescription: required('Default description', L.metaDescription),
      removeOgImage: flag('Remove sharing image'),
    })
    .partial()
    .strict(),

  branding: z.object({ removeLogo: flag('Remove logo'), removeFavicon: flag('Remove favicon') }).partial().strict(),
});

export const settingsSectionParamsSchema = z
  .object({
    section: z.enum(Object.keys(SETTINGS_SECTION_PATHS), {
      error: `Section must be one of: ${Object.keys(SETTINGS_SECTION_PATHS).join(', ')}.`,
    }),
  })
  .strict();
