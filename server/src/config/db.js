import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

mongoose.set('strictQuery', true);
// Defence in depth against NoSQL operator injection: any filter object passed
// to find()/findOne()/updateOne() etc. that contains `$`-keys is wrapped in
// $eq, so client input like { "$ne": null } can never act as a query operator.
// Code that genuinely needs operators in a filter must wrap them in
// mongoose.trusted({ ... }). Request input is also validated (see validation/).
mongoose.set('sanitizeFilter', true);
// If the connection drops, Mongoose queues queries for up to 10s, then fails
// them with a "buffering timed out" error (mapped to HTTP 503 in errorHandler).
mongoose.set('bufferTimeoutMS', 10_000);

let listenersAttached = false;
let suppressDisconnectWarning = false;

function attachListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => {
    if (!suppressDisconnectWarning) logger.warn('MongoDB disconnected');
  });
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
  mongoose.connection.on('error', (err) => logger.error(`MongoDB error: ${err.message}`));
}

/** Removes any credentials from a MongoDB URI so it is safe to log. */
export function redactMongoUri(uri) {
  return uri.replace(/\/\/[^@/]+@/, '//<credentials>@');
}

export async function connectDB(uri) {
  attachListeners();
  suppressDisconnectWarning = true; // a failed first attempt is reported by the caller
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  } finally {
    suppressDisconnectWarning = false;
  }
  const { host, name } = mongoose.connection;
  logger.info(`MongoDB connected (host: ${host}, database: ${name})`);
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState === 0) return;
  suppressDisconnectWarning = true;
  try {
    await mongoose.disconnect();
    logger.info('MongoDB connection closed');
  } finally {
    suppressDisconnectWarning = false;
  }
}

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

export function getDbStatus() {
  return STATES[mongoose.connection.readyState] ?? 'unknown';
}
