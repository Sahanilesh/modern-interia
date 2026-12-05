import mongoose from 'mongoose';
import { isCloudinaryConfigured } from '../../config/cloudinary.js';
import { GalleryItem } from '../../models/GalleryItem.js';
import { Project } from '../../models/Project.js';

/**
 * GET /api/admin/overview: real data for the dashboard landing page.
 * Modules that are not built yet report `available: false` and `count: null`
 * (never a made-up number). Never returns secrets: only whether Cloudinary
 * settings are present, not their values.
 */
export async function getOverview(req, res) {
  const [total, published, galleryTotal, galleryPublished] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ status: 'published' }),
    GalleryItem.countDocuments(),
    GalleryItem.countDocuments({ status: 'published' }),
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
        { key: 'enquiries', label: 'Enquiries', available: false, count: null },
      ],
    },
  });
}
