import mongoose from 'mongoose';
import { DAYS_OF_WEEK, SETTINGS_IMAGES, SETTINGS_KEY, SETTINGS_LIMITS as L } from '../constants/settings.js';
import { DEFAULT_SETTINGS as D } from '../data/defaultSettings.js';

const CLOUDINARY_URL_PATTERN = /^https:\/\/res\.cloudinary\.com\/[^/\s]+\/image\/upload\/\S+$/;
const TIME_PATTERN = /^(?:|(?:[01]\d|2[0-3]):[0-5]\d)$/;
const sub = (definition) => new mongoose.Schema(definition, { _id: false });

/** Cloudinary image metadata. Always produced by the server's upload step, never by the client. */
const settingsImageSchema = sub({
  secureUrl: { type: String, required: true, maxlength: 600, match: [CLOUDINARY_URL_PATTERN, 'Image URL must be a Cloudinary HTTPS URL.'] },
  publicId: { type: String, required: true, trim: true, maxlength: 300 },
  width: { type: Number, min: 1 },
  height: { type: Number, min: 1 },
  alt: { type: String, trim: true, maxlength: L.alt, default: '' },
});
const image = { type: settingsImageSchema, default: null };

/** A string field whose default is the current website content. */
const text = (section, field, max) => ({ type: String, trim: true, maxlength: max, default: D[section][field] });

const businessSchema = sub({
  businessName: text('business', 'businessName', L.businessName),
  tagline: text('business', 'tagline', L.tagline),
  shortDescription: text('business', 'shortDescription', L.shortDescription),
  businessEmail: { ...text('business', 'businessEmail', L.email), lowercase: true },
  primaryPhone: text('business', 'primaryPhone', 30),
  whatsappNumber: text('business', 'whatsappNumber', 30),
  alternatePhone: text('business', 'alternatePhone', 30),
  businessAddress: text('business', 'businessAddress', L.address),
  city: text('business', 'city', L.place),
  state: text('business', 'state', L.place),
  country: text('business', 'country', L.place),
  postalCode: text('business', 'postalCode', L.postalCode),
});

const homepageSchema = sub({
  heroHeading: text('homepage', 'heroHeading', L.heroHeading),
  heroSubheading: text('homepage', 'heroSubheading', L.heroSubheading),
  heroDescription: text('homepage', 'heroDescription', L.heroDescription),
  primaryButtonText: text('homepage', 'primaryButtonText', L.buttonText),
  primaryButtonLink: text('homepage', 'primaryButtonLink', L.link),
  secondaryButtonText: text('homepage', 'secondaryButtonText', L.buttonText),
  secondaryButtonLink: text('homepage', 'secondaryButtonLink', L.link),
  heroImage: image,
});

const aboutSchema = sub({
  aboutHeading: text('about', 'aboutHeading', L.aboutHeading),
  aboutSubheading: text('about', 'aboutSubheading', L.aboutSubheading),
  aboutDescription: text('about', 'aboutDescription', L.aboutDescription),
  aboutImage: image,
  experienceText: text('about', 'experienceText', L.experienceText),
});

const socialSchema = sub(Object.fromEntries(Object.keys(D.social).map((field) => [field, text('social', field, L.url)])));

const daySchema = sub({
  day: { type: String, required: true, enum: DAYS_OF_WEEK },
  isOpen: { type: Boolean, default: false },
  opensAt: { type: String, default: '', match: [TIME_PATTERN, 'Use a 24-hour time such as 09:30.'] },
  closesAt: { type: String, default: '', match: [TIME_PATTERN, 'Use a 24-hour time such as 18:00.'] },
  note: { type: String, trim: true, maxlength: L.dayNote, default: '' },
});

const hoursSchema = sub({
  showOnWebsite: { type: Boolean, default: false },
  days: {
    type: [daySchema],
    default: () => D.hours.days.map((day) => ({ ...day })),
    validate: { validator: (days) => days.length === DAYS_OF_WEEK.length, message: 'All seven days are required.' },
  },
});

const footerSchema = sub({
  footerDescription: text('footer', 'footerDescription', L.footerDescription),
  copyrightText: text('footer', 'copyrightText', L.copyrightText),
  footerCTAHeading: text('footer', 'footerCTAHeading', L.ctaHeading),
  footerCTADescription: text('footer', 'footerCTADescription', L.ctaDescription),
});

const seoSchema = sub({
  defaultMetaTitle: text('seo', 'defaultMetaTitle', L.metaTitle),
  defaultMetaDescription: text('seo', 'defaultMetaDescription', L.metaDescription),
  ogImage: image,
});

const brandingSchema = sub({ logo: image, favicon: image });

const section = (schema) => ({ type: schema, default: () => ({}) });

/**
 * Website settings: business details and editable website content.
 *
 * Singleton: there is exactly one document, identified by key "site". The key
 * is unique (database index) and immutable, so a second settings document can
 * never be created, even by two requests at the same moment.
 *
 * Every field defaults to the content the website showed before settings
 * existed, so a section or field added later is filled in automatically.
 */
const websiteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, enum: [SETTINGS_KEY], default: SETTINGS_KEY, required: true, unique: true, immutable: true },
    business: section(businessSchema),
    homepage: section(homepageSchema),
    about: section(aboutSchema),
    social: section(socialSchema),
    hours: section(hoursSchema),
    footer: section(footerSchema),
    seo: section(seoSchema),
    branding: section(brandingSchema),
  },
  { timestamps: true, collection: 'websitesettings' },
);

export const WebsiteSettings = mongoose.models.WebsiteSettings ?? mongoose.model('WebsiteSettings', websiteSettingsSchema);

/** All Cloudinary public ids referenced by a settings document (or plain object). */
export function settingsImageIds(settings) {
  if (!settings) return [];
  return Object.entries(SETTINGS_IMAGES)
    .map(([field, { section: name }]) => settings[name]?.[field]?.publicId)
    .filter(Boolean);
}
