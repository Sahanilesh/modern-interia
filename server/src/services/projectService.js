import mongoose from 'mongoose';
import { CLOUDINARY_FOLDERS } from '../config/cloudinary.js';
import { Project, projectImageIds } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import { escapeRegex, RESERVED_SLUGS, slugify } from '../utils/slug.js';
import { imageStorage } from './imageStorage.js';

const PROJECT_FOLDER_PREFIX = `${CLOUDINARY_FOLDERS.projects}/`;
const UPLOAD_CONCURRENCY = 3;

const notFound = () => new AppError(404, 'Project not found.');

/* ------------------------------------------------------------------ */
/* Slugs                                                               */
/* ------------------------------------------------------------------ */

/**
 * Returns a slug based on `title` that no other project uses:
 * "modern-kitchen", then "modern-kitchen-2", "modern-kitchen-3", ...
 */
export async function generateUniqueSlug(title, excludeId) {
  const base = slugify(title) || 'project';
  const pattern = new RegExp(`^${escapeRegex(base)}(?:-(\\d+))?$`);
  const filter = { slug: mongoose.trusted({ $regex: pattern }) };
  if (excludeId) filter._id = mongoose.trusted({ $ne: excludeId });

  const taken = new Set((await Project.find(filter).select('slug').lean()).map((p) => p.slug));
  if (!taken.has(base) && !RESERVED_SLUGS.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

async function assertSlugAvailable(slug, excludeId) {
  const filter = { slug };
  if (excludeId) filter._id = mongoose.trusted({ $ne: excludeId });
  if (await Project.exists(filter)) {
    throw new AppError(409, 'That URL slug is already used by another project.', {
      slug: 'This slug is already used by another project.',
    });
  }
}

const isSlugConflict = (err) => err?.code === 11000 && (err.keyPattern?.slug || /slug/.test(err.message ?? ''));

/* ------------------------------------------------------------------ */
/* Cloudinary helpers                                                  */
/* ------------------------------------------------------------------ */

async function mapWithConcurrency(items, limit, fn) {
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
 * Uploads files to the projects folder. All-or-nothing: if any upload fails,
 * the ones that succeeded are deleted again and a 502 is thrown, so a failed
 * save never leaves stray images behind.
 */
async function uploadFiles(files) {
  if (files.length === 0) return [];
  const settled = await mapWithConcurrency(files, UPLOAD_CONCURRENCY, (file) =>
    imageStorage.upload(file.buffer, { folder: CLOUDINARY_FOLDERS.projects }).then(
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

/** Best-effort removal of images uploaded during a request that did not complete. */
async function discardUploads(images) {
  if (images.length === 0) return;
  const { failed } = await destroyImages(images.map((image) => image.publicId));
  if (failed.length > 0) {
    logger.warn(`Could not remove ${failed.length} unsaved upload(s) from Cloudinary: ${failed.join(', ')}`);
  }
}

async function destroyImages(publicIds) {
  const failed = [];
  await mapWithConcurrency(publicIds, UPLOAD_CONCURRENCY, async (publicId) => {
    try {
      await imageStorage.destroy(publicId);
    } catch (error) {
      failed.push(publicId);
      logger.warn(`Cloudinary delete failed for ${publicId}: ${error?.message ?? 'unknown error'}`);
    }
  });
  return { deleted: publicIds.length - failed.length, failed };
}

/**
 * Deletes images that are no longer used. Called only AFTER the database
 * change has succeeded. Safety rules:
 *   - only ids inside the projects folder are ever deleted,
 *   - ids still referenced by ANY project are skipped (never delete another project's image).
 * Failures are reported, not thrown: the database change already happened, so
 * the request still succeeds and the response carries a warning.
 */
export async function deleteUnusedImages(publicIds) {
  const candidates = [...new Set(publicIds)].filter((id) => typeof id === 'string' && id.startsWith(PROJECT_FOLDER_PREFIX));
  if (candidates.length === 0) return { deleted: 0, failed: [] };

  const inUse = await Project.find({
    $or: [
      { 'coverImage.publicId': mongoose.trusted({ $in: candidates }) },
      { 'images.publicId': mongoose.trusted({ $in: candidates }) },
    ],
  })
    .select('coverImage.publicId images.publicId')
    .lean();
  const referenced = new Set(inUse.flatMap(projectImageIds));
  return destroyImages(candidates.filter((id) => !referenced.has(id)));
}

/* ------------------------------------------------------------------ */
/* Image plan                                                          */
/* ------------------------------------------------------------------ */

/**
 * Checks the image plan against the uploaded files and the project's current
 * images BEFORE anything is uploaded. Returns a function that builds the final
 * { coverImage, images } once the uploads have finished.
 *
 * `existingImages` is a Map(publicId -> image) of THIS project's images only,
 * so a request can never attach (and later delete) another project's image.
 */
function preparePlan({ coverPlan, imagesPlan, files, existingImages }) {
  const coverFiles = files.coverImage ?? [];
  const imageFiles = files.images ?? [];
  const details = {};
  const seenIds = new Set();

  const checkExisting = (entry, key) => {
    if (!existingImages.has(entry.publicId)) details[key] = 'This image does not belong to this project.';
    else if (seenIds.has(entry.publicId)) details[key] = 'The same image is used twice.';
    seenIds.add(entry.publicId);
  };

  if (coverPlan?.source === 'existing') checkExisting(coverPlan, 'coverImage');
  if (coverPlan?.source === 'upload' && coverFiles.length !== 1) details.coverImage = 'Choose a cover image file to upload.';
  if (coverPlan?.source !== 'upload' && coverFiles.length > 0) details.coverImage = 'A cover image file was sent but not used.';

  const usedIndexes = new Set();
  (imagesPlan ?? []).forEach((entry, i) => {
    const key = `images.${i}`;
    if (entry.source === 'existing') checkExisting(entry, key);
    else if (entry.fileIndex >= imageFiles.length) details[key] = 'The image file for this entry is missing.';
    else if (usedIndexes.has(entry.fileIndex)) details[key] = 'The same uploaded file is used twice.';
    else usedIndexes.add(entry.fileIndex);
  });
  if (imagesPlan === undefined && imageFiles.length > 0) details.images = 'Image files were sent without an image list.';
  else if (usedIndexes.size !== imageFiles.length) details.images = 'Every uploaded image must appear in the image list.';

  if (Object.keys(details).length > 0) {
    throw new AppError(400, 'Please correct the highlighted fields.', details);
  }

  const toStored = (image, alt) => ({
    secureUrl: image.secureUrl,
    publicId: image.publicId,
    width: image.width,
    height: image.height,
    alt,
  });

  return {
    files: [...coverFiles, ...imageFiles],
    build(uploaded) {
      const uploadedCover = coverFiles.length ? uploaded[0] : undefined;
      const uploadedImages = uploaded.slice(coverFiles.length);
      const result = {};
      if (coverPlan !== undefined) {
        if (coverPlan === null) result.coverImage = null;
        else if (coverPlan.source === 'existing') result.coverImage = toStored(existingImages.get(coverPlan.publicId), coverPlan.alt);
        else result.coverImage = toStored(uploadedCover, coverPlan.alt);
      }
      if (imagesPlan !== undefined) {
        result.images = imagesPlan.map((entry) =>
          entry.source === 'existing'
            ? toStored(existingImages.get(entry.publicId), entry.alt)
            : toStored(uploadedImages[entry.fileIndex], entry.alt),
        );
      }
      return result;
    },
  };
}

function imagesById(project) {
  const map = new Map();
  if (project.coverImage?.publicId) map.set(project.coverImage.publicId, project.coverImage.toObject?.() ?? project.coverImage);
  for (const image of project.images ?? []) map.set(image.publicId, image.toObject?.() ?? image);
  return map;
}

/* ------------------------------------------------------------------ */
/* Create / update / delete                                            */
/* ------------------------------------------------------------------ */

const TEXT_FIELDS = ['title', 'shortDescription', 'description', 'category', 'location', 'featured', 'status', 'displayOrder'];

function mapSaveError(err) {
  if (err instanceof mongoose.Error.VersionError) {
    return new AppError(409, 'This project was changed elsewhere while you were editing. Reload it and try again.');
  }
  if (isSlugConflict(err)) {
    return new AppError(409, 'That URL slug is already used by another project.', {
      slug: 'This slug is already used by another project.',
    });
  }
  // Model-level rules (e.g. "cover required to publish"): surface the reason itself,
  // so quick actions in the list show something more useful than "Validation failed."
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
    const messages = Object.values(details);
    return new AppError(400, messages.length === 1 ? messages[0] : 'Validation failed.', details);
  }
  return err;
}

/** Creates a project, uploading any images first. Returns the saved document. */
export async function createProject(input, files = {}) {
  const { coverImage: coverPlan, images: imagesPlan, slug: requestedSlug, ...rest } = input;
  if (requestedSlug) await assertSlugAvailable(requestedSlug);

  const plan = preparePlan({ coverPlan, imagesPlan, files, existingImages: new Map() });
  const uploaded = await uploadFiles(plan.files);

  try {
    const imageFields = plan.build(uploaded);
    // Auto-generated slugs can race with a parallel create: retry with a fresh slug.
    for (let attempt = 0; ; attempt += 1) {
      const project = new Project({
        ...rest,
        ...imageFields,
        slug: requestedSlug ?? (await generateUniqueSlug(rest.title)),
        publishedAt: rest.status === 'published' ? new Date() : null,
      });
      try {
        return await project.save();
      } catch (err) {
        if (!requestedSlug && isSlugConflict(err) && attempt < 2) continue;
        throw err;
      }
    }
  } catch (err) {
    await discardUploads(uploaded);
    throw mapSaveError(err);
  }
}

/**
 * Updates a project. Order of operations protects existing data:
 *   1. validate the image plan against THIS project's images,
 *   2. upload new files (rolled back if anything fails),
 *   3. save with optimistic concurrency (409 if changed meanwhile; new uploads rolled back),
 *   4. only then delete images that are no longer used.
 * Returns { project, cleanup: { deleted, failed } }.
 */
export async function updateProject(id, input, files = {}) {
  const project = await Project.findById(id);
  if (!project) throw notFound();

  const { coverImage: coverPlan, images: imagesPlan, slug: requestedSlug, ...rest } = input;
  if (requestedSlug && requestedSlug !== project.slug) await assertSlugAvailable(requestedSlug, project._id);

  const previousIds = projectImageIds(project);
  const plan = preparePlan({ coverPlan, imagesPlan, files, existingImages: imagesById(project) });
  const uploaded = await uploadFiles(plan.files);

  try {
    for (const field of TEXT_FIELDS) {
      if (rest[field] !== undefined) project[field] = rest[field];
    }
    if (requestedSlug) project.slug = requestedSlug;
    Object.assign(project, plan.build(uploaded));
    if (project.status === 'published' && !project.publishedAt) project.publishedAt = new Date();
    await project.save();
  } catch (err) {
    await discardUploads(uploaded);
    throw mapSaveError(err);
  }

  const currentIds = new Set(projectImageIds(project));
  const cleanup = await deleteUnusedImages(previousIds.filter((publicId) => !currentIds.has(publicId)));
  return { project, cleanup };
}

/** Sets status (publishing requires a cover image; enforced by the model). */
export async function setProjectStatus(id, status) {
  const project = await Project.findById(id);
  if (!project) throw notFound();
  project.status = status;
  if (status === 'published' && !project.publishedAt) project.publishedAt = new Date();
  try {
    return await project.save();
  } catch (err) {
    throw mapSaveError(err);
  }
}

export async function setProjectFeatured(id, featured) {
  const project = await Project.findById(id);
  if (!project) throw notFound();
  project.featured = featured;
  try {
    return await project.save();
  } catch (err) {
    throw mapSaveError(err);
  }
}

/** Deletes the project first, then its images. Returns { cleanup }. */
export async function deleteProject(id) {
  const project = await Project.findByIdAndDelete(id);
  if (!project) throw notFound();
  const cleanup = await deleteUnusedImages(projectImageIds(project));
  return { project, cleanup };
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

/** Builds a Mongo filter field by field from VALIDATED query values only. */
export function buildProjectFilter({ search, category, status, featured } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (featured !== undefined) filter.featured = featured;
  if (search) {
    const pattern = mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' });
    filter.$or = [{ title: pattern }, { shortDescription: pattern }, { location: pattern }];
  }
  return filter;
}

/** Paginated query. `sort` comes from sortSchema (allow-listed field). */
export async function listProjects({ filter, sort, page, limit, select }) {
  const [items, total] = await Promise.all([
    Project.find(filter)
      .sort({ ...sort, publishedAt: sort.publishedAt ?? -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select(select)
      .lean({ virtuals: false }),
    Project.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}
