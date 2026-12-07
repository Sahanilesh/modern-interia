import mongoose from 'mongoose';
import { CLOUDINARY_FOLDERS } from '../config/cloudinary.js';
import { MAX_IMAGE_SIDE, SETTINGS_IMAGES, SETTINGS_KEY } from '../constants/settings.js';
import { DEFAULT_SETTINGS } from '../data/defaultSettings.js';
import { settingsImageIds, WebsiteSettings } from '../models/WebsiteSettings.js';
import { AppError } from '../utils/AppError.js';
import { detectImageType } from '../utils/imageFiles.js';
import { readImageSize } from '../utils/imageSize.js';
import { destroyImages, discardUploads, uploadFiles, validationErrorToAppError } from './imageUploads.js';

/*
 * Website settings: one document (key "site"), edited one section at a time.
 *
 * Each section update is a single atomic $set on that section's own fields, so
 * saving one section can never reset or overwrite another, and two admins
 * saving different sections at once cannot undo each other's changes.
 */

export const SETTINGS_FOLDER_PREFIX = `${CLOUDINARY_FOLDERS.settings}/`;
const FILTER = { key: SETTINGS_KEY };

/** Image fields belonging to a section, e.g. 'branding' -> ['logo', 'favicon']. */
const imageFieldsOf = (section) => Object.keys(SETTINGS_IMAGES).filter((field) => SETTINGS_IMAGES[field].section === section);

/** Request-only keys (image flags and alt texts) that are not stored as-is. */
const CONTROL_KEYS = new Set(Object.values(SETTINGS_IMAGES).flatMap((rule) => [rule.removeFlag, rule.altField].filter(Boolean)));

/* ------------------------------------------------------------------ */
/* Reading and initialising                                            */
/* ------------------------------------------------------------------ */

/** The settings document, or null if it has not been created yet. Never writes. */
export function findSettings() {
  return WebsiteSettings.findOne(FILTER);
}

/**
 * Returns the settings document, creating it from DEFAULT_SETTINGS if it does
 * not exist. Never changes an existing document. Safe under concurrency: the
 * unique key means only one insert can win; the others read the winner.
 * Resolves with { settings, created }.
 */
export async function ensureSettings() {
  const existing = await findSettings();
  if (existing) return { settings: existing, created: false };
  try {
    const result = await WebsiteSettings.findOneAndUpdate(
      FILTER,
      { $setOnInsert: { key: SETTINGS_KEY, ...structuredClone(DEFAULT_SETTINGS) } },
      { upsert: true, returnDocument: 'after', includeResultMetadata: true, runValidators: true },
    );
    return { settings: result.value, created: !result.lastErrorObject?.updatedExisting };
  } catch (err) {
    if (err?.code === 11000) return { settings: await findSettings(), created: false };
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

/** Checks type, size and dimensions of the uploaded files BEFORE anything is uploaded. */
function checkImageFiles(files) {
  for (const [field, list] of Object.entries(files)) {
    const file = list[0];
    const rule = SETTINGS_IMAGES[field];
    const type = detectImageType(file.buffer);
    if (rule.maxBytes && file.size > rule.maxBytes) {
      throw new AppError(413, `${rule.label} must be ${rule.maxBytes / (1024 * 1024)} MB or smaller.`, {
        [field]: `${rule.label} must be ${rule.maxBytes / (1024 * 1024)} MB or smaller.`,
      });
    }
    const size = readImageSize(file.buffer, type);
    const fail = (message) => new AppError(400, message, { [field]: message });
    if (!size) throw fail(`${rule.label}: the image size could not be read. Please use a standard JPEG, PNG or WebP file.`);
    const { width, height } = size;
    if (width > MAX_IMAGE_SIDE || height > MAX_IMAGE_SIDE) throw fail(`${rule.label} is too large (at most ${MAX_IMAGE_SIDE} px per side).`);
    if (width < rule.minWidth || height < rule.minHeight) {
      throw fail(`${rule.label} must be at least ${rule.minWidth} × ${rule.minHeight} px (this one is ${width} × ${height} px).`);
    }
    if (rule.square && Math.abs(width - height) > Math.max(1, Math.round(width * 0.02))) {
      throw fail(`${rule.label} must be square (this one is ${width} × ${height} px).`);
    }
  }
}

/**
 * Deletes images that are no longer used by the settings document.
 * Only ids inside the SETTINGS folder are ever deleted (never project, gallery
 * or service images), and an id still referenced by any settings field is kept.
 * Never throws; returns { deleted, failed, skipped }.
 */
export async function deleteUnusedSettingsImages(publicIds) {
  const candidates = [...new Set(publicIds.filter(Boolean))];
  // Settings folder only, and no '..' or empty segments that could point elsewhere.
  const inFolder = candidates.filter((id) => id.startsWith(SETTINGS_FOLDER_PREFIX) && !id.split('/').some((part) => part === '' || part === '..' || part === '.'));
  const current = new Set(settingsImageIds(await findSettings()));
  const deletable = inFolder.filter((id) => !current.has(id));
  const skipped = candidates.filter((id) => !deletable.includes(id));
  if (deletable.length === 0) return { deleted: 0, failed: [], skipped };
  const { deleted, failed } = await destroyImages(deletable);
  return { deleted, failed, skipped };
}

/* ------------------------------------------------------------------ */
/* Updating a section                                                  */
/* ------------------------------------------------------------------ */

function crossCheck(section, merged) {
  if (section === 'homepage') {
    const text = merged.secondaryButtonText;
    const link = merged.secondaryButtonLink;
    if (text && !link) throw new AppError(400, 'Add a link for the secondary button, or clear its text.', { secondaryButtonLink: 'Enter a link for this button.' });
    if (!text && link) throw new AppError(400, 'Add text for the secondary button, or clear its link.', { secondaryButtonText: 'Enter the button text.' });
  }
}

/**
 * Updates one section. `input` is the validated body for that section, `files`
 * the parsed upload fields ({ heroImage: [file], ... }).
 *
 * Image order of operations (same rule as every other module):
 *   1. validate everything, including each file's real type and dimensions,
 *   2. upload new files to the settings folder,
 *   3. save with one atomic update that only applies if the images being
 *      replaced are still the ones this request saw (otherwise 409, and the
 *      new uploads are removed again),
 *   4. only then delete the replaced or removed images (settings folder only).
 * Resolves with { settings, cleanup }.
 */
export async function updateSettingsSection(section, input, files = {}) {
  const allowed = imageFieldsOf(section);
  const sent = Object.fromEntries(Object.entries(files).filter(([, list]) => list?.length > 0));
  for (const field of Object.keys(sent)) {
    if (!allowed.includes(field)) {
      throw new AppError(400, `"${field}" cannot be uploaded in the ${section} section.`, { files: 'Unexpected image field.' });
    }
  }
  for (const field of allowed) {
    const { removeFlag } = SETTINGS_IMAGES[field];
    if (sent[field] && input[removeFlag]) {
      throw new AppError(400, 'Choose either a new image or removing the image, not both.', { [field]: 'Choose either a new image or removing it.' });
    }
  }
  const textKeys = Object.keys(input).filter((key) => !CONTROL_KEYS.has(key));
  const imageChange = allowed.some((field) => sent[field] || input[SETTINGS_IMAGES[field].removeFlag] || input[SETTINGS_IMAGES[field].altField] !== undefined);
  if (textKeys.length === 0 && !imageChange) throw new AppError(400, 'Nothing to update.');

  checkImageFiles(sent);

  const { settings: current } = await ensureSettings();
  const currentSection = current[section]?.toObject?.() ?? current[section] ?? {};
  crossCheck(section, { ...currentSection, ...Object.fromEntries(textKeys.map((key) => [key, input[key]])) });

  const $set = {};
  for (const key of textKeys) $set[`${section}.${key}`] = input[key];

  // Upload first (all-or-nothing), then build the image changes.
  const uploadFields = Object.keys(sent);
  const uploadedList = await uploadFiles(uploadFields.map((field) => sent[field][0]), CLOUDINARY_FOLDERS.settings);
  const uploaded = Object.fromEntries(uploadFields.map((field, i) => [field, uploadedList[i]]));

  const filter = { ...FILTER };
  const replacedIds = [];
  for (const field of allowed) {
    const { removeFlag, altField } = SETTINGS_IMAGES[field];
    const path = `${section}.${field}`;
    const existing = currentSection[field] ?? null;
    const alt = altField && input[altField] !== undefined ? input[altField] : (existing?.alt ?? '');
    if (uploaded[field]) {
      $set[path] = { ...uploaded[field], alt: altField ? alt : '' };
    } else if (input[removeFlag]) {
      $set[path] = null;
    } else if (altField && input[altField] !== undefined && existing) {
      $set[`${path}.alt`] = alt;
      continue;
    } else {
      continue;
    }
    // Only replace/remove the image this request saw (protects against a concurrent change):
    // the same public id, or still no image (null matches a missing field too).
    if (existing) {
      filter[`${path}.publicId`] = existing.publicId;
      replacedIds.push(existing.publicId);
    } else {
      filter[path] = null;
    }
  }

  let saved;
  try {
    saved = await WebsiteSettings.findOneAndUpdate(filter, { $set }, { returnDocument: 'after', runValidators: true });
  } catch (err) {
    await discardUploads(uploadedList);
    if (err instanceof mongoose.Error.ValidationError) throw validationErrorToAppError(err);
    throw err;
  }
  if (!saved) {
    await discardUploads(uploadedList);
    throw new AppError(409, 'These settings were changed elsewhere while you were editing. Reload the page and try again.');
  }

  const cleanup = replacedIds.length ? await deleteUnusedSettingsImages(replacedIds) : null;
  return { settings: saved, cleanup };
}

/**
 * Creates the settings document from the existing website content if it does
 * not exist yet. Never changes an existing document (admin edits are kept).
 * Resolves with { created: boolean }.
 */
export async function initializeSettings() {
  const { created } = await ensureSettings();
  return { created };
}
