import mongoose from 'mongoose';
import { TESTIMONIAL_LIMITS as L, TESTIMONIAL_STATUSES } from '../constants/testimonials.js';

const isInteger = (message) => ({ validator: Number.isInteger, message });

/**
 * A client testimonial. Only the admin creates testimonials (there is no
 * public submission), and they stay hidden until explicitly published.
 *
 * permissionConfirmed records that the admin confirmed this is a genuine
 * review from a real client who agreed to it being shown. Publishing is
 * refused without it, so sample or invented text can never go live by mistake.
 */
const testimonialSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: [true, 'Customer name is required.'], trim: true, maxlength: L.customerName },
    designation: { type: String, trim: true, maxlength: L.designation, default: '' },
    review: {
      type: String,
      required: [true, 'Review is required.'],
      trim: true,
      minlength: [L.reviewMin, `Review must be at least ${L.reviewMin} characters.`],
      maxlength: L.review,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required.'],
      min: [L.minRating, `Rating must be from ${L.minRating} to ${L.maxRating}.`],
      max: [L.maxRating, `Rating must be from ${L.minRating} to ${L.maxRating}.`],
      validate: isInteger('Rating must be a whole number.'),
    },
    projectType: { type: String, trim: true, maxlength: L.projectType, default: '' },
    location: { type: String, trim: true, maxlength: L.location, default: '' },
    status: { type: String, enum: TESTIMONIAL_STATUSES, default: 'draft' },
    featured: { type: Boolean, default: false },
    displayOrder: {
      type: Number,
      min: 0,
      max: L.maxDisplayOrder,
      default: 0,
      validate: isInteger('Display order must be a whole number.'),
    },
    permissionConfirmed: { type: Boolean, default: false },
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

testimonialSchema.pre('validate', function requirePermissionWhenPublished() {
  if (this.status === 'published' && !this.permissionConfirmed) {
    this.invalidate(
      'permissionConfirmed',
      'Confirm this is a genuine review that the client agreed to share before publishing it.',
    );
  }
});

// Public listing: published, featured first, then display order, then newest.
testimonialSchema.index({ status: 1, featured: -1, displayOrder: 1, publishedAt: -1 });
// Admin filters.
testimonialSchema.index({ status: 1, rating: 1, updatedAt: -1 });
testimonialSchema.index({ updatedAt: -1 });

export const Testimonial = mongoose.models.Testimonial ?? mongoose.model('Testimonial', testimonialSchema);
