import { v2 as cloudinary } from 'cloudinary';
import { AppError } from '../utils/AppError.js';
import { config } from './env.js';

/**
 * Central Cloudinary configuration.
 * Credentials come ONLY from server environment variables (CLOUDINARY_*),
 * are never sent to the browser and are never logged.
 */
export const CLOUDINARY_FOLDERS = Object.freeze({
  projects: 'modern-interia/projects',
  gallery: 'modern-interia/gallery',
  services: 'modern-interia/services',
  settings: 'modern-interia/settings',
});

let configured = false;

export function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
}

/** Returns the configured SDK, or throws a 503 if credentials are missing. */
export function getCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new AppError(503, 'Image storage is not configured on the server. Images cannot be uploaded right now.');
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: config.cloudinary.cloudName,
      api_key: config.cloudinary.apiKey,
      api_secret: config.cloudinary.apiSecret,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}
