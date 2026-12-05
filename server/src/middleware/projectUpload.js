import { PROJECT_LIMITS } from '../constants/projectCategories.js';
import { createImageFormParser } from './imageFormParser.js';

/**
 * multipart/form-data parser for project create/update (or plain JSON).
 *
 * Expected parts:
 *   data        - JSON string with the project fields and image plan
 *   coverImage  - at most 1 file
 *   images      - at most PROJECT_LIMITS.maxUploadsPerRequest files
 */
export const parseProjectForm = createImageFormParser({
  entity: 'project',
  maxFileBytes: PROJECT_LIMITS.maxFileBytes,
  fields: [
    { name: 'coverImage', maxCount: 1 },
    { name: 'images', maxCount: PROJECT_LIMITS.maxUploadsPerRequest },
  ],
  tooManyMessage: `Upload at most 1 cover image and ${PROJECT_LIMITS.maxUploadsPerRequest} additional images at a time.`,
});
