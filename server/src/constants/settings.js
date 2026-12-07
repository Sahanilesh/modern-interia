/**
 * Website settings (Phase 3G): sections, limits and image rules.
 * The limits must match client/src/config/settings.js (a test checks this).
 */
export const SETTINGS_KEY = 'site';

export const SETTINGS_SECTIONS = Object.freeze(['business', 'homepage', 'about', 'social', 'hours', 'footer', 'seo', 'branding']);

/** URL segment -> section, for PATCH /api/admin/settings/:section. */
export const SETTINGS_SECTION_PATHS = Object.freeze({
  business: 'business',
  homepage: 'homepage',
  about: 'about',
  social: 'social',
  'business-hours': 'hours',
  footer: 'footer',
  seo: 'seo',
  branding: 'branding',
});

export const DAYS_OF_WEEK = Object.freeze(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

export const SETTINGS_LIMITS = Object.freeze({
  businessName: 80,
  tagline: 120,
  shortDescription: 300,
  email: 120,
  address: 200,
  place: 60, // city, state, country
  postalCode: 12,
  heroHeading: 80,
  heroSubheading: 80,
  heroDescription: 400,
  buttonText: 40,
  link: 300,
  aboutHeading: 120,
  aboutSubheading: 60,
  aboutDescription: 3000,
  experienceText: 160,
  alt: 200,
  url: 300,
  dayNote: 80,
  footerDescription: 300,
  copyrightText: 120,
  ctaHeading: 100,
  ctaDescription: 300,
  metaTitle: 70,
  metaDescription: 160,
  maxFileBytes: 5 * 1024 * 1024,
});

/**
 * Image fields: which section each belongs to, the request flag that removes
 * it, the alt-text field (if any) and the accepted size.
 * Dimensions are read from the file itself before anything is uploaded.
 */
export const SETTINGS_IMAGES = Object.freeze({
  heroImage: { section: 'homepage', removeFlag: 'removeHeroImage', altField: 'heroImageAlt', minWidth: 1200, minHeight: 600, label: 'Hero image' },
  aboutImage: { section: 'about', removeFlag: 'removeAboutImage', altField: 'aboutImageAlt', minWidth: 600, minHeight: 600, label: 'About image' },
  ogImage: { section: 'seo', removeFlag: 'removeOgImage', minWidth: 600, minHeight: 315, label: 'Sharing image' },
  logo: { section: 'branding', removeFlag: 'removeLogo', minWidth: 80, minHeight: 32, label: 'Logo' },
  favicon: { section: 'branding', removeFlag: 'removeFavicon', minWidth: 32, minHeight: 32, square: true, maxBytes: 1024 * 1024, label: 'Favicon' },
});
export const MAX_IMAGE_SIDE = 10_000;

/** Social links: each must be an https link on the platform's own website. */
export const SOCIAL_PLATFORMS = Object.freeze({
  instagramUrl: { label: 'Instagram', hosts: ['instagram.com'] },
  facebookUrl: { label: 'Facebook', hosts: ['facebook.com', 'fb.com'] },
  linkedinUrl: { label: 'LinkedIn', hosts: ['linkedin.com'] },
  youtubeUrl: { label: 'YouTube', hosts: ['youtube.com', 'youtu.be'] },
  pinterestUrl: { label: 'Pinterest', hosts: ['pinterest.com', 'pinterest.co.in', 'pin.it'] },
});
