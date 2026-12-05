import { GALLERY_LIMITS } from '../constants/galleryCategories.js';
import { createImageFormParser } from './imageFormParser.js';

/**
 * multipart/form-data parser for gallery create/update (or plain JSON).
 *
 * Expected parts:
 *   data   - JSON string with the gallery item fields
 *   image  - at most 1 file (required on create; on update it replaces the image)
 */
export const parseGalleryForm = createImageFormParser({
  entity: 'gallery',
  maxFileBytes: GALLERY_LIMITS.maxFileBytes,
  fields: [{ name: 'image', maxCount: 1 }],
  tooManyMessage: 'Upload one image per gallery item.',
});
