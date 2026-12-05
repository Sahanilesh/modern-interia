import { getCloudinary } from '../config/cloudinary.js';

/**
 * Thin wrapper around the Cloudinary SDK: the only module that talks to Cloudinary.
 *
 * It is a plain object on purpose: automated tests replace `upload` and
 * `destroy` with fakes, so the test suite never uploads to or deletes from a
 * real Cloudinary account.
 */
export const imageStorage = {
  /**
   * Uploads an image buffer (already type-checked) and resolves with
   * { publicId, secureUrl, width, height }.
   */
  upload(buffer, { folder }) {
    const cloudinary = getCloudinary();
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          // Second line of defence: Cloudinary itself rejects other formats.
          allowed_formats: ['jpg', 'png', 'webp'],
          unique_filename: true,
          use_filename: false,
          overwrite: false,
          // Store at most 2560 px on the long side (saves storage, still sharp on large screens).
          transformation: [{ width: 2560, height: 2560, crop: 'limit' }],
          timeout: 60_000,
        },
        (error, result) => {
          if (error) return reject(error);
          return resolve({
            publicId: result.public_id,
            secureUrl: result.secure_url,
            width: result.width,
            height: result.height,
          });
        },
      );
      stream.end(buffer);
    });
  },

  /** Deletes one image. "not found" counts as success (already gone). */
  async destroy(publicId) {
    const cloudinary = getCloudinary();
    const response = await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
    if (response?.result !== 'ok' && response?.result !== 'not found') {
      throw new Error(`Cloudinary returned "${response?.result ?? 'no result'}"`);
    }
  },
};
