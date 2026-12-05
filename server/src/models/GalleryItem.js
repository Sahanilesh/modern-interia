import mongoose from 'mongoose';
import { GALLERY_CATEGORY_VALUES, GALLERY_STATUSES } from '../constants/galleryCategories.js';

const CLOUDINARY_URL_PATTERN = /^https:\/\/res\.cloudinary\.com\/[^/\s]+\/image\/upload\/\S+$/;

/** Cloudinary image metadata. Always produced by the server's upload step, never by the client. */
const galleryImageSchema = new mongoose.Schema(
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
  },
  { _id: false },
);

/**
 * One gallery photo. Separate from projects: gallery items never reference
 * project images and live in their own Cloudinary folder.
 */
const galleryItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    category: { type: String, required: true, enum: GALLERY_CATEGORY_VALUES },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    // A gallery item IS an image, so it always has one (drafts included).
    image: { type: galleryImageSchema, required: [true, 'Add an image.'] },
    alt: { type: String, trim: true, maxlength: 200, default: '' },
    displayOrder: {
      type: Number,
      min: 0,
      max: 9999,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Display order must be a whole number.' },
    },
    status: { type: String, enum: GALLERY_STATUSES, default: 'draft' },
    publishedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    // save() fails with a VersionError if the document changed since it was loaded.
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

// Published images must be described for screen readers and search engines.
galleryItemSchema.pre('validate', function requireAltWhenPublished() {
  if (this.status === 'published' && !this.alt?.trim()) {
    this.invalidate('alt', 'Add alt text before publishing this image.');
  }
});

// Public listing: status + optional category, ordered by displayOrder then newest.
galleryItemSchema.index({ status: 1, category: 1, displayOrder: 1, publishedAt: -1 });
galleryItemSchema.index({ status: 1, displayOrder: 1, publishedAt: -1 });
// One Cloudinary asset belongs to at most one gallery item.
galleryItemSchema.index({ 'image.publicId': 1 }, { unique: true });

export const GalleryItem = mongoose.models.GalleryItem ?? mongoose.model('GalleryItem', galleryItemSchema);
