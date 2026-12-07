import { SETTINGS_IMAGES, SETTINGS_LIMITS } from '../constants/settings.js';
import { createImageFormParser } from './imageFormParser.js';

/**
 * multipart/form-data parser for settings sections (or plain JSON). Same shared
 * parser as projects, gallery and services: files stay in memory and are checked
 * by their real content (JPEG, PNG or WebP only).
 *
 * Expected parts: "data" (JSON with the section's fields) plus at most one file
 * per image field (heroImage, aboutImage, ogImage, logo, favicon). The service
 * checks that the files belong to the section being saved.
 */
export const parseSettingsForm = createImageFormParser({
  entity: 'settings',
  maxFileBytes: SETTINGS_LIMITS.maxFileBytes,
  fields: Object.keys(SETTINGS_IMAGES).map((name) => ({ name, maxCount: 1 })),
  tooManyMessage: 'Upload at most one file per image.',
});
