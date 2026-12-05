import mongoose from 'mongoose';
import { PROJECT_CATEGORY_VALUES, PROJECT_LIMITS, PROJECT_STATUSES } from '../constants/projectCategories.js';

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CLOUDINARY_URL_PATTERN = /^https:\/\/res\.cloudinary\.com\/[^/\s]+\/image\/upload\/\S+$/;

/** Cloudinary image metadata. URLs and ids are always produced by the server's upload step. */
const imageSchema = new mongoose.Schema(
  {
    secureUrl: {
      type: String,
      required: true,
      maxlength: 600,
      match: [CLOUDINARY_URL_PATTERN, 'Image URL must be a Cloudinary HTTPS URL.'],
    },
    publicId: { type: String, required: true, trim: true, maxlength: 300 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    alt: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true, // creates the unique index
      lowercase: true,
      trim: true,
      maxlength: 100,
      match: [SLUG_PATTERN, 'Slug may only contain lowercase letters, numbers and hyphens.'],
    },
    shortDescription: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    category: { type: String, required: true, enum: PROJECT_CATEGORY_VALUES },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    coverImage: { type: imageSchema, default: null },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (images) => images.length <= PROJECT_LIMITS.maxImages,
        message: `A project can have at most ${PROJECT_LIMITS.maxImages} additional images.`,
      },
    },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: PROJECT_STATUSES, default: 'draft' },
    displayOrder: {
      type: Number,
      min: 0,
      max: 9999,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Display order must be a whole number.' },
    },
    publishedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    // save() fails with a VersionError if the document changed since it was
    // loaded, so two edits can never silently overwrite each other.
    optimisticConcurrency: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// A published project must have a cover image (it is used on every card).
projectSchema.pre('validate', function requireCoverWhenPublished() {
  if (this.status === 'published' && !this.coverImage?.publicId) {
    this.invalidate('coverImage', 'Add a cover image before publishing this project.');
  }
});

// Public listing: status + optional category, ordered by displayOrder then newest.
projectSchema.index({ status: 1, category: 1, displayOrder: 1, publishedAt: -1 });
projectSchema.index({ status: 1, displayOrder: 1, publishedAt: -1 });
// Featured projects on the homepage.
projectSchema.index({ status: 1, featured: 1, displayOrder: 1 });

export const Project = mongoose.models.Project ?? mongoose.model('Project', projectSchema);

/** Every Cloudinary public id referenced by a project (cover + additional images). */
export function projectImageIds(project) {
  const ids = (project.images ?? []).map((image) => image.publicId);
  if (project.coverImage?.publicId) ids.unshift(project.coverImage.publicId);
  return ids;
}
