import mongoose from 'mongoose';
import { Testimonial } from '../models/Testimonial.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/slug.js';
import { validationErrorToAppError } from './imageUploads.js';

const EDITABLE_FIELDS = [
  'customerName',
  'designation',
  'review',
  'rating',
  'projectType',
  'location',
  'status',
  'featured',
  'displayOrder',
  'permissionConfirmed',
];

const notFound = () => new AppError(404, 'Testimonial not found.');

function mapSaveError(err) {
  if (err instanceof mongoose.Error.VersionError) {
    return new AppError(409, 'This testimonial was changed elsewhere while you were editing. Reload it and try again.');
  }
  if (err instanceof mongoose.Error.ValidationError) return validationErrorToAppError(err);
  return err;
}

/** Sets publishedAt the first time a testimonial is published (kept when unpublished, like gallery items). */
function stampPublished(testimonial) {
  if (testimonial.status === 'published' && !testimonial.publishedAt) testimonial.publishedAt = new Date();
}

async function save(testimonial) {
  try {
    return await testimonial.save();
  } catch (err) {
    throw mapSaveError(err);
  }
}

export async function createTestimonial(input) {
  const testimonial = new Testimonial(input);
  stampPublished(testimonial);
  return save(testimonial);
}

/** Loads, applies the change, validates and saves (409 if it changed in between). */
async function change(id, apply) {
  const testimonial = await Testimonial.findById(id);
  if (!testimonial) throw notFound();
  apply(testimonial);
  stampPublished(testimonial);
  return save(testimonial);
}

/** Partial update from VALIDATED input: only known fields are copied. */
export const updateTestimonial = (id, input) =>
  change(id, (testimonial) => {
    for (const field of EDITABLE_FIELDS) {
      if (input[field] !== undefined) testimonial[field] = input[field];
    }
  });

/** Publish / unpublish. Publishing requires permissionConfirmed (enforced by the model). */
export const setTestimonialStatus = (id, status) =>
  change(id, (testimonial) => {
    testimonial.status = status;
  });

export const setTestimonialFeatured = (id, featured) =>
  change(id, (testimonial) => {
    testimonial.featured = featured;
  });

export const setTestimonialOrder = (id, displayOrder) =>
  change(id, (testimonial) => {
    testimonial.displayOrder = displayOrder;
  });

export async function deleteTestimonial(id) {
  const testimonial = await Testimonial.findByIdAndDelete(id);
  if (!testimonial) throw notFound();
  return testimonial;
}

/** Builds a Mongo filter field by field from VALIDATED query values only. */
export function buildTestimonialFilter({ search, status, rating, featured } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (rating !== undefined) filter.rating = rating;
  if (featured !== undefined) filter.featured = featured;
  if (search) {
    const pattern = mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' });
    filter.$or = [{ customerName: pattern }, { review: pattern }, { location: pattern }, { projectType: pattern }];
  }
  return filter;
}

/** Public order: featured first, then display order (lower first), then most recently published. */
export const PUBLIC_TESTIMONIAL_SORT = Object.freeze({ featured: -1, displayOrder: 1, publishedAt: -1, _id: -1 });

/** Paginated query. `sort` is an allow-listed sort object; _id is added so ties are always ordered the same way. */
export async function listTestimonials({ filter, sort, page, limit, select }) {
  const [items, total] = await Promise.all([
    Testimonial.find(filter)
      .sort({ ...sort, _id: sort._id ?? -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select(select)
      .lean(),
    Testimonial.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

/** Counts for the dashboard overview. */
export async function getTestimonialCounts() {
  const [total, published] = await Promise.all([
    Testimonial.countDocuments(),
    Testimonial.countDocuments({ status: 'published' }),
  ]);
  return { total, published, drafts: total - published };
}
