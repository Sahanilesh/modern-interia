import mongoose from 'mongoose';
import { CLOUDINARY_FOLDERS } from '../config/cloudinary.js';
import { INITIAL_SERVICES } from '../data/initialServices.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, RESERVED_SLUGS, slugify } from '../utils/slug.js';
import { destroyImages, discardUploads, uploadFiles, validationErrorToAppError } from './imageUploads.js';

/*
 * Business services ("Service" documents). Named serviceService.js because
 * every module's business logic lives in services/<module>Service.js.
 */

export const SERVICE_FOLDER_PREFIX = `${CLOUDINARY_FOLDERS.services}/`;
const TEXT_FIELDS = ['title', 'shortDescription', 'description', 'category', 'features', 'status', 'featured', 'displayOrder'];
const SLUG_TAKEN = { slug: 'This slug is already used by another service.' };

const notFound = () => new AppError(404, 'Service not found.');
const slugConflict = () => new AppError(409, 'That slug is already used by another service.', SLUG_TAKEN);
const isSlugConflict = (err) => err?.code === 11000 && (err.keyPattern?.slug || /slug/.test(err.message ?? ''));

function mapSaveError(err) {
  if (err instanceof mongoose.Error.VersionError) {
    return new AppError(409, 'This service was changed elsewhere while you were editing. Reload it and try again.');
  }
  if (isSlugConflict(err)) return slugConflict();
  if (err instanceof mongoose.Error.ValidationError) return validationErrorToAppError(err);
  return err;
}

/* ------------------------------------------------------------------ */
/* Slugs                                                               */
/* ------------------------------------------------------------------ */

/** "modular-kitchens", then "modular-kitchens-2", ... (never a reserved word). */
export async function generateUniqueServiceSlug(title) {
  const base = slugify(title) || 'service';
  const pattern = new RegExp(`^${escapeRegex(base)}(?:-(\\d+))?$`);
  const taken = new Set((await Service.find({ slug: mongoose.trusted({ $regex: pattern }) }).select('slug').lean()).map((s) => s.slug));
  if (!taken.has(base) && !RESERVED_SLUGS.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

async function assertSlugAvailable(slug, excludeId) {
  const filter = { slug };
  if (excludeId) filter._id = mongoose.trusted({ $ne: excludeId });
  if (await Service.exists(filter)) throw slugConflict();
}

/* ------------------------------------------------------------------ */
/* Images (shared upload/delete logic in imageUploads.js)              */
/* ------------------------------------------------------------------ */

/** Uploads the request's single "image" file (if any) into the SERVICES folder only. */
async function uploadServiceImage(files) {
  const file = files?.image?.[0];
  if (!file) return null;
  const [uploaded] = await uploadFiles([file], CLOUDINARY_FOLDERS.services);
  return uploaded;
}

const toStoredImage = (image, alt) => ({
  secureUrl: image.secureUrl,
  publicId: image.publicId,
  width: image.width,
  height: image.height,
  alt: alt ?? '',
});

/**
 * Deletes service images that are no longer used. Called only AFTER the
 * database change has succeeded. Safety rules:
 *   - only ids inside modern-interia/services/ are ever deleted (project and
 *     gallery images, or anything else in the account, are skipped),
 *   - ids still referenced by ANY service are skipped.
 * Never throws: returns { deleted, failed, skipped }.
 */
export async function deleteUnusedServiceImages(publicIds) {
  const unique = [...new Set(publicIds)].filter((id) => typeof id === 'string');
  const candidates = unique.filter((id) => id.startsWith(SERVICE_FOLDER_PREFIX));
  const skipped = unique.filter((id) => !id.startsWith(SERVICE_FOLDER_PREFIX));
  if (candidates.length === 0) return { deleted: 0, failed: [], skipped };

  const inUse = await Service.find({ 'coverImage.publicId': mongoose.trusted({ $in: candidates }) })
    .select('coverImage.publicId')
    .lean();
  const referenced = new Set(inUse.map((s) => s.coverImage.publicId));
  const result = await destroyImages(candidates.filter((id) => !referenced.has(id)));
  return { ...result, skipped };
}

const NO_CLEANUP = Object.freeze({ deleted: 0, failed: [], skipped: [] });

/* ------------------------------------------------------------------ */
/* Create / update / delete                                            */
/* ------------------------------------------------------------------ */

/** Creates a service. The image is optional. Validates BEFORE uploading. */
export async function createService(input, files = {}) {
  const { slug: requestedSlug, coverImageAlt, ...rest } = input;
  if (requestedSlug) await assertSlugAvailable(requestedSlug);

  const service = new Service({
    ...rest,
    slug: requestedSlug ?? (await generateUniqueServiceSlug(rest.title)),
    publishedAt: rest.status === 'published' ? new Date() : null,
  });
  try {
    await service.validate();
  } catch (err) {
    throw mapSaveError(err);
  }

  const uploaded = await uploadServiceImage(files);
  if (uploaded) service.coverImage = toStoredImage(uploaded, coverImageAlt);
  // Auto-generated slugs can race with a parallel create: retry with a fresh slug.
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await service.save();
    } catch (err) {
      if (!requestedSlug && isSlugConflict(err) && attempt < 2) {
        service.slug = await generateUniqueServiceSlug(rest.title);
        continue;
      }
      if (uploaded) await discardUploads([uploaded]);
      throw mapSaveError(err);
    }
  }
}

/**
 * Updates a service. An "image" file REPLACES the cover image;
 * removeCoverImage: true removes it. Order of operations protects data:
 *   1. validate the new values,
 *   2. upload the new file (nothing saved if it fails),
 *   3. save with optimistic concurrency (409 if changed meanwhile; the new upload is removed),
 *   4. only then delete the old image (services folder only, and only if unused).
 * Returns { service, cleanup }.
 */
export async function updateService(id, input, files = {}) {
  const hasFile = Boolean(files?.image?.[0]);
  const { slug: requestedSlug, coverImageAlt, removeCoverImage, ...rest } = input;
  if (hasFile && removeCoverImage) {
    throw new AppError(400, 'Choose a new image or remove the current one, not both.', {
      image: 'Choose a new image or remove the current one, not both.',
    });
  }
  if (!hasFile && Object.keys(input).length === 0) throw new AppError(400, 'Nothing to update.');

  const service = await Service.findById(id);
  if (!service) throw notFound();
  if (requestedSlug && requestedSlug !== service.slug) await assertSlugAvailable(requestedSlug, service._id);

  for (const field of TEXT_FIELDS) {
    if (rest[field] !== undefined) service[field] = rest[field];
  }
  if (requestedSlug) service.slug = requestedSlug;
  if (service.status === 'published' && !service.publishedAt) service.publishedAt = new Date();
  const previousId = service.coverImage?.publicId;
  if (removeCoverImage) service.coverImage = null;
  else if (coverImageAlt !== undefined && service.coverImage) service.coverImage.alt = coverImageAlt;
  try {
    await service.validate();
  } catch (err) {
    throw mapSaveError(err);
  }

  const uploaded = await uploadServiceImage(files);
  try {
    if (uploaded) service.coverImage = toStoredImage(uploaded, coverImageAlt ?? service.coverImage?.alt);
    await service.save();
  } catch (err) {
    if (uploaded) await discardUploads([uploaded]);
    throw mapSaveError(err);
  }

  const replacedOrRemoved = previousId && previousId !== service.coverImage?.publicId;
  const cleanup = replacedOrRemoved ? await deleteUnusedServiceImages([previousId]) : NO_CLEANUP;
  return { service, cleanup };
}

async function change(id, apply) {
  const service = await Service.findById(id);
  if (!service) throw notFound();
  apply(service);
  if (service.status === 'published' && !service.publishedAt) service.publishedAt = new Date();
  try {
    return await service.save();
  } catch (err) {
    throw mapSaveError(err);
  }
}

export const setServiceStatus = (id, status) =>
  change(id, (service) => {
    service.status = status;
  });

export const setServiceFeatured = (id, featured) =>
  change(id, (service) => {
    service.featured = featured;
  });

export const setServiceOrder = (id, displayOrder) =>
  change(id, (service) => {
    service.displayOrder = displayOrder;
  });

/** Deletes the record first, then its image. Returns { service, cleanup }. */
export async function deleteService(id) {
  const service = await Service.findByIdAndDelete(id);
  if (!service) throw notFound();
  const cleanup = service.coverImage?.publicId ? await deleteUnusedServiceImages([service.coverImage.publicId]) : NO_CLEANUP;
  return { service, cleanup };
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

/** Builds a Mongo filter field by field from VALIDATED query values only. */
export function buildServiceFilter({ search, status, featured } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (featured !== undefined) filter.featured = featured;
  if (search) {
    const pattern = mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' });
    filter.$or = [{ title: pattern }, { shortDescription: pattern }, { description: pattern }];
  }
  return filter;
}

/** Display order, then title (case-insensitive), then id, so ties are always ordered the same way. */
const ORDER = { displayOrder: 1, title: 1, _id: 1 };
const TITLE_COLLATION = { locale: 'en', strength: 2 };

export async function listServices({ filter, sort = ORDER, page = 1, limit = 50, select }) {
  const [items, total] = await Promise.all([
    Service.find(filter)
      .collation(TITLE_COLLATION)
      .sort({ ...sort, title: sort.title ?? 1, _id: sort._id ?? 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select(select)
      .lean(),
    Service.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function getServiceCounts() {
  const [total, published] = await Promise.all([Service.countDocuments(), Service.countDocuments({ status: 'published' })]);
  return { total, published, drafts: total - published };
}

/* ------------------------------------------------------------------ */
/* Initial records                                                     */
/* ------------------------------------------------------------------ */

/**
 * Creates the initial services (data/initialServices.js) that do not exist yet.
 * Idempotent and non-destructive:
 *   - a service whose slug already exists is left exactly as it is (never overwritten),
 *   - running it again creates nothing new,
 *   - new records are drafts unless `publish` is true (explicit approval).
 * Each record is validated by the model before it is inserted.
 * Returns { created: [slug], skipped: [slug] }.
 */
export async function seedInitialServices({ publish = false } = {}) {
  await Service.init(); // make sure the unique slug index exists
  const created = [];
  const skipped = [];
  for (const [index, data] of INITIAL_SERVICES.entries()) {
    const doc = new Service({
      ...data,
      features: [...data.features],
      displayOrder: (index + 1) * 10,
      status: publish ? 'published' : 'draft',
      publishedAt: publish ? new Date() : null,
    });
    await doc.validate();
    const { _id, __v, ...fields } = doc.toObject();
    // $setOnInsert only writes when no document with this slug exists, atomically.
    const result = await Service.updateOne(
      { slug: data.slug },
      { $setOnInsert: { ...fields, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true, timestamps: false },
    );
    (result.upsertedCount === 1 ? created : skipped).push(data.slug);
  }
  return { created, skipped };
}
