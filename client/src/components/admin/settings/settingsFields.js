import { normalizePhone } from '../../../config/enquiry.js';
import { SETTINGS_LIMITS as L, SOCIAL_PLATFORMS } from '../../../config/settings.js';

/*
 * Field definitions and client-side checks for the admin Settings page.
 * The server applies the same rules again (server/src/validation/settingsSchemas.js).
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UNSAFE_LINK_CHARS = /[\s<>"'`\\]/;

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

function isSocialUrl(field, value) {
  if (UNSAFE_LINK_CHARS.test(value)) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && !url.username && SOCIAL_PLATFORMS[field].hosts.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

const PHONE_MESSAGE = 'Enter a 10-digit Indian mobile number, or an international number starting with + (e.g. +44 20 7946 0958).';

/** Field helpers: { name, label, type, max, required, hint, validate(value, all) -> true | message } */
const text = (name, label, max, extra = {}) => ({ name, label, type: 'text', max, required: true, ...extra });
const optionalText = (name, label, max, extra = {}) => ({ name, label, type: 'text', max, required: false, ...extra });
const area = (name, label, max, extra = {}) => ({ name, label, type: 'textarea', max, required: true, rows: 3, ...extra });
const phone = (name, label, required, hint) => ({
  name,
  label,
  type: 'tel',
  max: 30,
  required,
  hint,
  validate: (value) => (!required && !value.trim()) || normalizePhone(value) !== null || PHONE_MESSAGE,
});
const link = (name, label, required, hint) => ({
  name,
  label,
  type: 'text',
  max: L.link,
  required,
  hint,
  validate: (value) =>
    (!required && !value.trim()) || isSafeLink(value.trim()) || 'Use a page of this website starting with / (e.g. /contact) or a full https:// link.',
});

export const GENERAL_FIELDS = [
  text('businessName', 'Business name', L.businessName, { hint: 'Shown in the logo wordmark, page titles and messages.' }),
  text('tagline', 'Tagline', L.tagline, { hint: 'Shown in the footer.' }),
  area('shortDescription', 'Short description', L.shortDescription, { hint: 'Used at the top of the About page and as its search-engine description.' }),
];

export const CONTACT_FIELDS = [
  {
    name: 'businessEmail',
    label: 'Business email',
    type: 'email',
    max: L.email,
    required: true,
    validate: (value) => EMAIL.test(value.trim()) || 'Enter a valid email address.',
  },
  phone('primaryPhone', 'Primary phone', true, 'Shown in the header, footer and on the Contact page. Write it the way it should be displayed.'),
  phone('whatsappNumber', 'WhatsApp number', true, 'Every “WhatsApp us” button opens a chat with this number.'),
  phone('alternatePhone', 'Alternate phone', false, 'Optional. Shown on the Contact page.'),
  optionalText('businessAddress', 'Street address', L.address, { hint: 'Optional. Leave empty to show only the city, state and country.' }),
  text('city', 'City', L.place),
  text('state', 'State', L.place),
  text('country', 'Country', L.place),
  optionalText('postalCode', 'Postal code', L.postalCode, {
    validate: (value) => !value.trim() || /^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/.test(value.trim()) || 'Enter a valid postal code.',
  }),
];

export const SOCIAL_FIELDS = Object.entries(SOCIAL_PLATFORMS).map(([name, { label, hosts }]) => ({
  name,
  label: `${label} page`,
  type: 'url',
  max: L.url,
  required: false,
  placeholder: `https://www.${hosts[0]}/…`,
  validate: (value) => !value.trim() || isSocialUrl(name, value.trim()) || `Enter your ${label} page as an https:// link on ${hosts[0]}.`,
}));

export const HOMEPAGE_FIELDS = [
  text('heroHeading', 'Hero heading', L.heroHeading, { hint: 'First line of the large homepage heading.' }),
  optionalText('heroSubheading', 'Hero subheading', L.heroSubheading, { hint: 'Optional second line, shown in gold italics.' }),
  area('heroDescription', 'Hero description', L.heroDescription),
  text('primaryButtonText', 'Primary button text', L.buttonText),
  link('primaryButtonLink', 'Primary button link', true, 'A page of this website such as /projects, or a full https:// link.'),
  optionalText('secondaryButtonText', 'Secondary button text', L.buttonText, {
    hint: 'Optional. Leave both secondary fields empty to hide the button.',
    validate: (value, all) => Boolean(value.trim()) === Boolean(all.secondaryButtonLink?.trim()) || 'Enter both the text and the link, or neither.',
  }),
  link('secondaryButtonLink', 'Secondary button link', false),
];

export const ABOUT_FIELDS = [
  optionalText('aboutSubheading', 'Small heading (eyebrow)', L.aboutSubheading, { hint: 'Optional, shown above the heading, e.g. “Who we are”.' }),
  text('aboutHeading', 'Heading', L.aboutHeading),
  area('aboutDescription', 'Description', L.aboutDescription, { rows: 9, hint: 'Separate paragraphs with an empty line.' }),
  optionalText('experienceText', 'Experience highlight', L.experienceText, {
    hint: 'Optional, shown as a highlighted line. Only state facts you can stand behind. Leave empty to hide it.',
  }),
];

export const FOOTER_FIELDS = [
  area('footerDescription', 'Footer description', L.footerDescription),
  text('copyrightText', 'Copyright text', L.copyrightText, { hint: 'Shown after “© {current year}”.' }),
  text('footerCTAHeading', 'Call-to-action heading', L.ctaHeading, { hint: 'The closing “Let’s discuss your space” banner shown on several pages.' }),
  area('footerCTADescription', 'Call-to-action description', L.ctaDescription),
];

export const SEO_FIELDS = [
  text('defaultMetaTitle', 'Default page title', L.metaTitle, { hint: 'Used for the homepage and any page without its own title. Up to 70 characters.' }),
  area('defaultMetaDescription', 'Default description', L.metaDescription, {
    hint: 'Shown by search engines and when links are shared. Up to 160 characters.',
  }),
];
