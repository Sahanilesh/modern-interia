import mongoose from 'mongoose';
import {
  ENQUIRY_LIMITS,
  ENQUIRY_SERVICE_VALUES,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
} from '../constants/enquiry.js';

/**
 * A project enquiry sent through the website contact form.
 *
 * Stores only what the business needs to follow up: no IP address, user agent,
 * passwords, payment details or documents. Values are validated and normalised
 * by validation/enquirySchemas.js before they reach the model; the limits here
 * are a second line of defence.
 */
const enquirySchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: ENQUIRY_LIMITS.customerName },
    // Normalised, e.g. +919876543210 (see utils/phone.js).
    phone: { type: String, required: true, trim: true, maxlength: 16, match: /^\+[1-9]\d{7,14}$/ },
    email: { type: String, trim: true, lowercase: true, maxlength: ENQUIRY_LIMITS.email, default: '' },
    service: { type: String, required: true, enum: ENQUIRY_SERVICE_VALUES },
    location: { type: String, required: true, trim: true, maxlength: ENQUIRY_LIMITS.location },
    message: { type: String, required: true, trim: true, maxlength: ENQUIRY_LIMITS.message },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    adminNotes: { type: String, trim: true, maxlength: ENQUIRY_LIMITS.adminNotes, default: '' },
    source: { type: String, enum: ENQUIRY_SOURCES, default: 'website' },
    // First time the enquiry moved past "new". Kept if it is later reopened or closed.
    contactedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    // save() fails with a VersionError if the document changed since it was loaded.
    optimisticConcurrency: true,
  },
);

// Default admin list (newest first) and the status / service filters.
enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ service: 1, createdAt: -1 });
// Phone search and the duplicate-submission check.
enquirySchema.index({ phone: 1, createdAt: -1 });

export const Enquiry = mongoose.models.Enquiry ?? mongoose.model('Enquiry', enquirySchema);
