import mongoose from 'mongoose';
import { SERVICE_LIMITS as L, SERVICE_STATUSES } from '../constants/services.js';
import { SLUG_PATTERN } from './Project.js';

const CLOUDINARY_URL_PATTERN = /^https:\/\/res\.cloudinary\.com\/[^/\s]+\/image\/upload\/\S+$/;

/** Cloudinary image metadata. Always produced by the server's upload step, never by the client. */
const serviceImageSchema = new mongoose.Schema(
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
    alt: { type: String, trim: true, maxlength: L.alt, default: '' },
  },
  { _id: false },
);

/**
 * One business service, shown as a section of the public Services page
 * (/services#<slug>), in the homepage services list and in the footer.
 * The slug is also the value the contact form pre-selects (/contact?service=<slug>).
 */
const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required.'], trim: true, maxlength: L.title },
    slug: {
      type: String,
      required: true,
      unique: true, // creates the unique index
      lowercase: true,
      trim: true,
      maxlength: L.slug,
      match: [SLUG_PATTERN, 'Slug may only contain lowercase letters, numbers and hyphens.'],
    },
    shortDescription: {
      type: String,
      required: [true, 'Short description is required.'],
      trim: true,
      maxlength: L.shortDescription,
    },
    description: { type: String, trim: true, maxlength: L.description, default: '' },
    category: { type: String, trim: true, maxlength: L.category, default: '' },
    features: {
      type: [{ type: String, trim: true, maxlength: L.feature }],
      default: [],
      validate: {
        validator: (list) => list.length <= L.maxFeatures,
        message: `A service can list at most ${L.maxFeatures} features.`,
      },
    },
    // Optional: services without a photo are shown with a plain styled panel.
    coverImage: { type: serviceImageSchema, default: null },
    status: { type: String, enum: SERVICE_STATUSES, default: 'draft' },
    featured: { type: Boolean, default: false },
    displayOrder: {
      type: Number,
      min: 0,
      max: L.maxDisplayOrder,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Display order must be a whole number.' },
    },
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

// Public listing: published, ordered by display order then title.
serviceSchema.index({ status: 1, displayOrder: 1, title: 1 });
serviceSchema.index({ status: 1, featured: 1, displayOrder: 1 });
// Image clean-up checks whether an asset is still used by another service.
serviceSchema.index({ 'coverImage.publicId': 1 }, { sparse: true });

export const Service = mongoose.models.Service ?? mongoose.model('Service', serviceSchema);
