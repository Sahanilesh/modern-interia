import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

/** Converts known library errors into safe AppErrors. */
function normalizeError(err) {
  if (err instanceof AppError) return err;

  // Malformed JSON body or body too large (from express.json()).
  if (err.type === 'entity.parse.failed') return new AppError(400, 'Malformed JSON in request body.');
  if (err.type === 'entity.too.large') return new AppError(413, 'Request body is too large.');

  // CORS rejection from our origin callback.
  if (err.name === 'CorsError') return new AppError(403, err.message);

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
    return new AppError(400, 'Validation failed.', details);
  }
  if (err instanceof mongoose.Error.CastError) return new AppError(400, `Invalid value for ${err.path}.`);
  if (err.code === 11000) return new AppError(409, 'A record with that value already exists.');

  // Database unreachable while handling a request.
  if (
    err.name === 'MongooseServerSelectionError' ||
    err.name === 'MongoNotConnectedError' ||
    /buffering timed out/i.test(err.message ?? '')
  ) {
    return new AppError(503, 'Database temporarily unavailable. Please try again shortly.');
  }

  return null;
}

// Express identifies error middleware by its 4-argument signature.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const appError = normalizeError(err);
  const statusCode = appError?.statusCode ?? 500;

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${err.stack ?? err}`);
  }

  const body = {
    success: false,
    message: appError?.message ?? 'Something went wrong. Please try again later.',
  };
  if (appError?.details) body.details = appError.details;
  if (!config.isProduction && !appError) body.stack = err.stack;

  res.status(statusCode).json(body);
}
