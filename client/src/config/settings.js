/**
 * Website settings rules shared by the admin Settings page and the website.
 * Must match server/src/constants/settings.js (a server test checks this).
 */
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

/** Same rules the server applies to each image (checked again on the server). */
export const SETTINGS_IMAGES = Object.freeze({
  heroImage: { section: 'homepage', removeFlag: 'removeHeroImage', altField: 'heroImageAlt', minWidth: 1200, minHeight: 600, label: 'Hero image' },
  aboutImage: { section: 'about', removeFlag: 'removeAboutImage', altField: 'aboutImageAlt', minWidth: 600, minHeight: 600, label: 'About image' },
  ogImage: { section: 'seo', removeFlag: 'removeOgImage', minWidth: 600, minHeight: 315, label: 'Sharing image' },
  logo: { section: 'branding', removeFlag: 'removeLogo', minWidth: 80, minHeight: 32, label: 'Logo' },
  favicon: { section: 'branding', removeFlag: 'removeFavicon', minWidth: 32, minHeight: 32, square: true, maxBytes: 1024 * 1024, label: 'Favicon' },
});

export const SOCIAL_PLATFORMS = Object.freeze({
  instagramUrl: { label: 'Instagram', hosts: ['instagram.com'] },
  facebookUrl: { label: 'Facebook', hosts: ['facebook.com', 'fb.com'] },
  linkedinUrl: { label: 'LinkedIn', hosts: ['linkedin.com'] },
  youtubeUrl: { label: 'YouTube', hosts: ['youtube.com', 'youtu.be'] },
  pinterestUrl: { label: 'Pinterest', hosts: ['pinterest.com', 'pinterest.co.in', 'pin.it'] },
});
