import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { ALLOWED_IMAGE_TYPES, detectImageType } from '../utils/imageFiles.js';

const TYPES_TEXT = 'JPEG, PNG or WebP';

/** File names are client-supplied: shorten them before echoing them back in messages. */
const safeName = (name) => String(name ?? 'file').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 80);

/**
 * Builds a middleware that accepts either multipart/form-data (a "data" JSON
 * field plus image files) or plain JSON (text-only changes).
 *
 * Files are held in memory only for the duration of the request (never written
 * to disk), then streamed to Cloudinary by the service layer. Every file is
 * checked by its real content (magic bytes), not just its declared type.
 *
 * After it runs, req.body is the parsed data object and req.files is
 * { [fieldName]: File[] } (possibly empty).
 *
 * @param {object} options
 * @param {{ name: string, maxCount: number }[]} options.fields  allowed file fields
 * @param {number} options.maxFileBytes
 * @param {string} options.entity          used in messages, e.g. "project"
 * @param {string} options.tooManyMessage  shown when too many files are sent
 */
export function createImageFormParser({ fields, maxFileBytes, entity, tooManyMessage }) {
  const maxFiles = fields.reduce((sum, field) => sum + field.maxCount, 0);
  const maxMb = maxFileBytes / (1024 * 1024);

  const parser = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileBytes,
      files: maxFiles,
      fields: 2,
      fieldSize: 64 * 1024,
      parts: maxFiles + 3,
    },
    fileFilter(_req, file, callback) {
      if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
        return callback(
          new AppError(400, 'Unsupported image type.', { files: `"${safeName(file.originalname)}" is not a ${TYPES_TEXT} image.` }),
        );
      }
      return callback(null, true);
    },
  }).fields(fields);

  function toAppError(err) {
    if (!(err instanceof multer.MulterError)) return err;
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        return new AppError(413, `Each image must be ${maxMb} MB or smaller.`, { files: `Each image must be ${maxMb} MB or smaller.` });
      case 'LIMIT_FILE_COUNT':
      case 'LIMIT_UNEXPECTED_FILE':
        return new AppError(400, 'Too many images, or an unexpected file field.', { files: tooManyMessage });
      default:
        return new AppError(400, 'The upload could not be processed.');
    }
  }

  return function parseImageForm(req, res, next) {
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
          return next(new AppError(400, `Malformed ${entity} data.`));
        }
      }
      if (data === null || typeof data !== 'object' || Array.isArray(data)) {
        return next(new AppError(400, `Malformed ${entity} data.`));
      }

      req.files ??= {};
      for (const file of Object.values(req.files).flat()) {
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
  };
}
