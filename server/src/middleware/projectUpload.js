import multer from 'multer';
import { PROJECT_LIMITS } from '../constants/projectCategories.js';
import { AppError } from '../utils/AppError.js';
import { ALLOWED_IMAGE_TYPES, detectImageType } from '../utils/imageFiles.js';

const MAX_MB = PROJECT_LIMITS.maxFileBytes / (1024 * 1024);
const TYPES_TEXT = 'JPEG, PNG or WebP';

/** File names are client-supplied: shorten them before echoing them back in messages. */
const safeName = (name) => String(name ?? 'file').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 80);

/**
 * multipart/form-data parser for project create/update.
 * Files are held in memory only for the duration of the request (never written
 * to disk), then streamed to Cloudinary by the service layer.
 *
 * Expected parts:
 *   data        - JSON string with the project fields and image plan
 *   coverImage  - at most 1 file
 *   images      - at most PROJECT_LIMITS.maxUploadsPerRequest files
 */
const parser = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: PROJECT_LIMITS.maxFileBytes,
    files: PROJECT_LIMITS.maxUploadsPerRequest + 1,
    fields: 2,
    fieldSize: 64 * 1024,
    parts: PROJECT_LIMITS.maxUploadsPerRequest + 4,
  },
  fileFilter(_req, file, callback) {
    if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
      return callback(
        new AppError(400, 'Unsupported image type.', { files: `"${safeName(file.originalname)}" is not a ${TYPES_TEXT} image.` }),
      );
    }
    return callback(null, true);
  },
}).fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'images', maxCount: PROJECT_LIMITS.maxUploadsPerRequest },
]);

function toAppError(err) {
  if (!(err instanceof multer.MulterError)) return err;
  switch (err.code) {
    case 'LIMIT_FILE_SIZE':
      return new AppError(413, `Each image must be ${MAX_MB} MB or smaller.`, { files: `Each image must be ${MAX_MB} MB or smaller.` });
    case 'LIMIT_FILE_COUNT':
    case 'LIMIT_UNEXPECTED_FILE':
      return new AppError(400, 'Too many images, or an unexpected file field.', {
        files: `Upload at most 1 cover image and ${PROJECT_LIMITS.maxUploadsPerRequest} additional images at a time.`,
      });
    default:
      return new AppError(400, 'The upload could not be processed.');
  }
}

/**
 * Accepts either multipart/form-data (with files) or plain JSON (text-only
 * changes). After this middleware, req.body is the parsed project data object
 * and req.files is { coverImage?: File[], images?: File[] } (possibly empty).
 * Every file has been checked by its real content, not just its declared type.
 */
export function parseProjectForm(req, res, next) {
  if (!req.is('multipart/form-data')) {
    req.files = {};
    return next();
  }

  return parser(req, res, (err) => {
    if (err) return next(toAppError(err));

    let data = {};
    if (typeof req.body?.data === 'string' && req.body.data.trim() !== '') {
      try {
        data = JSON.parse(req.body.data);
      } catch {
        return next(new AppError(400, 'Malformed project data.'));
      }
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return next(new AppError(400, 'Malformed project data.'));
    }

    req.files ??= {};
    const allFiles = [...(req.files.coverImage ?? []), ...(req.files.images ?? [])];
    for (const file of allFiles) {
      const actual = detectImageType(file.buffer);
      if (!actual || actual !== file.mimetype) {
        return next(
          new AppError(400, 'Unsupported image type.', {
            files: `"${safeName(file.originalname)}" is not a valid ${TYPES_TEXT} image.`,
          }),
        );
      }
    }

    req.body = data;
    return next();
  });
}
