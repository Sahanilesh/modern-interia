import mongoose from 'mongoose';
import { isCloudinaryConfigured } from '../../config/cloudinary.js';
import { GalleryItem } from '../../models/GalleryItem.js';
import { Project } from '../../models/Project.js';
import { getEnquiryStats } from '../../services/enquiryService.js';
import { getTestimonialCounts } from '../../services/testimonialService.js';

/**
 * GET /api/admin/overview: real data for the dashboard landing page.
 * Every module reports real counts from MongoDB (a module that is not built
 * yet would report `available: false` and `count: null`, never a made-up
 * number). Never returns secrets: only whether Cloudinary settings are
 * present, not their values.
 */
export async function getOverview(req, res) {
  const [total, published, galleryTotal, galleryPublished, enquiries, testimonials] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ status: 'published' }),
    GalleryItem.countDocuments(),
    GalleryItem.countDocuments({ status: 'published' }),
    getEnquiryStats(),
    getTestimonialCounts(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      admin: req.admin,
      system: {
        databaseName: mongoose.connection.name,
        // Presence check only. The connection to Cloudinary is not tested here.
        imageStorageConfigured: isCloudinaryConfigured(),
      },
      modules: [
        { key: 'projects', label: 'Projects', available: true, count: total, published, drafts: total - published },
        {
          key: 'gallery',
          label: 'Gallery images',
          available: true,
          count: galleryTotal,
          published: galleryPublished,
          drafts: galleryTotal - galleryPublished,
        },
        { key: 'enquiries', label: 'Enquiries', available: true, count: enquiries.total, new: enquiries.byStatus.new },
        {
          key: 'testimonials',
          label: 'Testimonials',
          available: true,
          count: testimonials.total,
          published: testimonials.published,
          drafts: testimonials.drafts,
        },
      ],
      // Enquiry statistics for the dashboard: counts per status, latest enquiries, 14-day trend.
      enquiries,
    },
  });
}
