import { SERVICE_LIMITS } from '../constants/services.js';
import { createImageFormParser } from './imageFormParser.js';

/**
 * multipart/form-data parser for service create/update (or plain JSON).
 * Same shared parser as projects and gallery: files stay in memory and are
 * checked by their real content (JPEG, PNG or WebP only).
 *
 * Expected parts:
 *   data   - JSON string with the service fields
 *   image  - at most 1 file, optional (on update it replaces the cover image)
 */
export const parseServiceForm = createImageFormParser({
  entity: 'service',
  maxFileBytes: SERVICE_LIMITS.maxFileBytes,
  fields: [{ name: 'image', maxCount: 1 }],
  tooManyMessage: 'Upload one cover image per service.',
});
