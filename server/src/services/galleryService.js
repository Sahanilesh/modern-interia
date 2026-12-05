import mongoose from 'mongoose';
import { CLOUDINARY_FOLDERS } from '../config/cloudinary.js';
import { GalleryItem } from '../models/GalleryItem.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/slug.js';
import { destroyImages, discardUploads, uploadFiles, validationErrorToAppError } from './imageUploads.js';

export const GALLERY_FOLDER_PREFIX = `${CLOUDINARY_FOLDERS.gallery}/`;
const TEXT_FIELDS = ['title', 'description', 'category', 'location', 'alt', 'displayOrder', 'status'];

const notFound = () => new AppError(404, 'Gallery item not found.');

function mapSaveError(err) {
  if (err instanceof mongoose.Error.VersionError) {
    return new AppError(409, 'This gallery item was changed elsewhere while you were editing. Reload it and try again.');
  }
  if (err instanceof mongoose.Error.ValidationError) return validationErrorToAppError(err);
  if (err?.code === 11000) return new AppError(409, 'This image is already used by another gallery item.');
  return err;
}

const toStoredImage = (image) => ({
  secureUrl: image.secureUrl,
  publicId: image.publicId,
  width: image.width,
  height: image.height,
});

/** Uploads the request's single "image" file (if any) into the GALLERY folder only. */
async function uploadGalleryImage(files) {
  const file = files?.image?.[0];
  if (!file) return null;
  const [uploaded] = await uploadFiles([file], CLOUDINARY_FOLDERS.gallery);
  return uploaded;
}

/**
 * Deletes gallery images that are no longer used. Called only AFTER the
 * database change has succeeded. Safety rules:
 *   - only ids inside modern-interia/gallery/ are ever deleted (project images
 *     and anything else in the account are skipped, whatever is passed in),
 *   - ids still referenced by ANY gallery item are skipped.
 * Never throws: returns { deleted, failed, skipped }.
 */
export async function deleteUnusedGalleryImages(publicIds) {
  const unique = [...new Set(publicIds)].filter((id) => typeof id === 'string');
  const candidates = unique.filter((id) => id.startsWith(GALLERY_FOLDER_PREFIX));
  const skipped = unique.filter((id) => !id.startsWith(GALLERY_FOLDER_PREFIX));
  if (candidates.length === 0) return { deleted: 0, failed: [], skipped };

  const inUse = await GalleryItem.find({ 'image.publicId': mongoose.trusted({ $in: candidates }) })
    .select('image.publicId')
    .lean();
  const referenced = new Set(inUse.map((item) => item.image.publicId));
  const result = await destroyImages(candidates.filter((id) => !referenced.has(id)));
  return { ...result, skipped };
}

/** Creates a gallery item. An image file is required. */
export async function createGalleryItem(input, files = {}) {
  if (!files?.image?.[0]) {
    throw new AppError(400, 'Please correct the highlighted fields.', { image: 'Choose an image to upload.' });
  }
  // Validate the text fields BEFORE uploading, so an invalid form never touches Cloudinary.
  const item = new GalleryItem({ ...input, publishedAt: input.status === 'published' ? new Date() : null });
  try {
    await item.validate({ pathsToSkip: ['image'] });
  } catch (err) {
    throw mapSaveError(err);
  }

  const uploaded = await uploadGalleryImage(files);
  try {
    item.image = toStoredImage(uploaded);
    return await item.save();
  } catch (err) {
    await discardUploads([uploaded]);
    throw mapSaveError(err);
  }
}

/**
 * Updates a gallery item. If an "image" file is sent it REPLACES the image:
 *   1. validate the new values,
 *   2. upload the new file (nothing saved if it fails),
 *   3. save with optimistic concurrency (409 if changed meanwhile; the new upload is removed),
 *   4. only then delete the old image (gallery folder only, and only if unused).
 * Returns { item, cleanup }.
 */
export async function updateGalleryItem(id, input, files = {}) {
  const item = await GalleryItem.findById(id);
  if (!item) throw notFound();

  for (const field of TEXT_FIELDS) {
    if (input[field] !== undefined) item[field] = input[field];
  }
  if (item.status === 'published' && !item.publishedAt) item.publishedAt = new Date();
  try {
    await item.validate();
  } catch (err) {
    throw mapSaveError(err);
  }

  const previousId = item.image?.publicId;
  const uploaded = await uploadGalleryImage(files);
  try {
    if (uploaded) item.image = toStoredImage(uploaded);
    await item.save();
  } catch (err) {
    if (uploaded) await discardUploads([uploaded]);
    throw mapSaveError(err);
  }

  const cleanup = uploaded && previousId && previousId !== uploaded.publicId
    ? await deleteUnusedGalleryImages([previousId])
    : { deleted: 0, failed: [], skipped: [] };
  return { item, cleanup };
}

async function saveChange(id, apply) {
  const item = await GalleryItem.findById(id);
  if (!item) throw notFound();
  apply(item);
  try {
    return await item.save();
  } catch (err) {
    throw mapSaveError(err);
  }
}

/** Publish / unpublish (publishing requires alt text; enforced by the model). */
export const setGalleryItemStatus = (id, status) =>
  saveChange(id, (item) => {
    item.status = status;
    if (status === 'published' && !item.publishedAt) item.publishedAt = new Date();
  });

export const setGalleryItemOrder = (id, displayOrder) =>
  saveChange(id, (item) => {
    item.displayOrder = displayOrder;
  });

/** Deletes the record first, then its image. Returns { item, cleanup }. */
export async function deleteGalleryItem(id) {
  const item = await GalleryItem.findByIdAndDelete(id);
  if (!item) throw notFound();
  const cleanup = await deleteUnusedGalleryImages([item.image?.publicId]);
  return { item, cleanup };
}

/** Builds a Mongo filter field by field from VALIDATED query values only. */
export function buildGalleryFilter({ search, category, status } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (search) {
    const pattern = mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' });
    filter.$or = [{ title: pattern }, { location: pattern }];
  }
  return filter;
}

/** Paginated query. `sort` comes from sortSchema (allow-listed field). */
export async function listGalleryItems({ filter, sort, page, limit, select }) {
  const [items, total] = await Promise.all([
    GalleryItem.find(filter)
      .sort({ ...sort, publishedAt: sort.publishedAt ?? -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select(select)
      .lean(),
    GalleryItem.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}
