import mongoose from 'mongoose';
import { config } from '../../config/env.js';

/**
 * Content modules shown on the dashboard. `available: false` means the module
 * has not been built yet, so there is no real count to report. The count is
 * null (never a made-up number) until the module and its collection exist.
 */
const MODULES = [
  { key: 'projects', label: 'Projects', available: false, count: null },
  { key: 'gallery', label: 'Gallery images', available: false, count: null },
  { key: 'enquiries', label: 'Enquiries', available: false, count: null },
];

/**
 * GET /api/admin/overview: real data for the dashboard landing page.
 * Never returns secrets: only whether Cloudinary settings are present, not their values.
 */
export function getOverview(req, res) {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;

  res.status(200).json({
    success: true,
    data: {
      admin: req.admin,
      system: {
        databaseName: mongoose.connection.name,
        // Presence check only. The connection to Cloudinary is not tested here.
        imageStorageConfigured: Boolean(cloudName && apiKey && apiSecret),
      },
      modules: MODULES,
    },
  });
}
