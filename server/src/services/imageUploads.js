import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import { imageStorage } from './imageStorage.js';

/**
 * Upload/delete helpers shared by every module that stores images in Cloudinary
 * (projects, gallery, services, settings). Each module passes its OWN folder, and decides itself
 * which ids are safe to delete (see deleteUnused* in each service).
 */
const CONCURRENCY = 3;

export async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

/**
 * Deletes the given ids, one by one. Never throws: returns
 * { deleted, failed: [publicId] } so callers can report a warning.
 */
export async function destroyImages(publicIds) {
  const failed = [];
  await mapWithConcurrency(publicIds, CONCURRENCY, async (publicId) => {
    try {
      await imageStorage.destroy(publicId);
    } catch (error) {
      failed.push(publicId);
      logger.warn(`Cloudinary delete failed for ${publicId}: ${error?.message ?? 'unknown error'}`);
    }
  });
  return { deleted: publicIds.length - failed.length, failed };
}

/** Best-effort removal of images uploaded during a request that did not complete. */
export async function discardUploads(images) {
  if (images.length === 0) return;
  const { failed } = await destroyImages(images.map((image) => image.publicId));
  if (failed.length > 0) {
    logger.warn(`Could not remove ${failed.length} unsaved upload(s) from Cloudinary: ${failed.join(', ')}`);
  }
}

/**
 * Uploads files (multer memory files) into `folder`. All-or-nothing: if any
 * upload fails, the ones that succeeded are deleted again and an error is
 * thrown, so a failed save never leaves stray images behind.
 * Resolves with [{ publicId, secureUrl, width, height }] in the same order.
 */
export async function uploadFiles(files, folder) {
  if (!folder) throw new Error('uploadFiles: a destination folder is required');
  if (files.length === 0) return [];
  const settled = await mapWithConcurrency(files, CONCURRENCY, (file) =>
    imageStorage.upload(file.buffer, { folder }).then(
      (image) => ({ ok: true, image }),
      (error) => ({ ok: false, error }),
    ),
  );

  const failed = settled.filter((r) => !r.ok);
  const uploaded = settled.filter((r) => r.ok).map((r) => r.image);
  if (failed.length > 0) {
    if (failed[0].error instanceof AppError) {
      await discardUploads(uploaded);
      throw failed[0].error; // e.g. 503 storage not configured
    }
    logger.error(`Image upload failed (${failed.length} of ${files.length}): ${failed[0].error?.message ?? 'unknown error'}`);
    await discardUploads(uploaded);
    throw new AppError(502, 'Image upload failed. Nothing was saved. Please try again.');
  }
  return uploaded;
}

/** Converts a mongoose ValidationError into a 400 whose message is the single reason when there is one. */
export function validationErrorToAppError(err) {
  const details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
  const messages = Object.values(details);
  return new AppError(400, messages.length === 1 ? messages[0] : 'Validation failed.', details);
}
