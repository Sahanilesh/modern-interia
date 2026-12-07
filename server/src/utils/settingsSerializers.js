import { SETTINGS_IMAGES, SETTINGS_SECTIONS } from '../constants/settings.js';
import { DEFAULT_SETTINGS } from '../data/defaultSettings.js';

/** Plain copy of each section (document, lean object or the defaults). */
function sectionsOf(settings) {
  const source = settings?.toObject ? settings.toObject() : (settings ?? DEFAULT_SETTINGS);
  return Object.fromEntries(SETTINGS_SECTIONS.map((name) => [name, structuredClone(source[name] ?? DEFAULT_SETTINGS[name])]));
}

/** Admin view: every section with full image metadata, plus the last update time. */
export function toAdminSettings(settings) {
  return { ...sectionsOf(settings), updatedAt: settings?.updatedAt ?? null };
}

/**
 * Public view: only what website visitors need. No database ids, keys,
 * timestamps or Cloudinary public ids; images become { url, alt, width, height };
 * business hours are only included when the admin chose to show them.
 */
export function toPublicSettings(settings) {
  const sections = sectionsOf(settings);
  for (const [field, { section }] of Object.entries(SETTINGS_IMAGES)) {
    const image = sections[section][field];
    sections[section][field] = image ? { url: image.secureUrl, alt: image.alt ?? '', width: image.width ?? null, height: image.height ?? null } : null;
  }
  sections.hours = sections.hours.showOnWebsite
    ? { showOnWebsite: true, days: sections.hours.days.map(({ day, isOpen, opensAt, closesAt, note }) => ({ day, isOpen, opensAt, closesAt, note })) }
    : { showOnWebsite: false, days: [] };
  return sections;
}
