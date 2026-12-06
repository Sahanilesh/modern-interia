import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Loads server/.env (if present) using Node's built-in loader, then validates
 * and exports a frozen configuration object. Values already present in the
 * real environment (e.g. set by a hosting provider) take precedence.
 */
const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = path.join(serverRoot, '.env');

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

// process.loadEnvFile does not overwrite existing variables, but it does set
// empty strings for blank placeholders. Treat empty strings as "not set".
const read = (key) => {
  const value = process.env[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
};

const nodeEnv = read('NODE_ENV') ?? 'development';
const isProduction = nodeEnv === 'production';

const sameSite = (read('COOKIE_SAME_SITE') ?? 'lax').toLowerCase();
if (!['lax', 'strict', 'none'].includes(sameSite)) {
  throw new Error('COOKIE_SAME_SITE must be one of: lax, strict, none');
}

const clientUrls = (read('CLIENT_URL') ?? 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const config = Object.freeze({
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: Number.parseInt(read('PORT') ?? '5000', 10),
  mongodbUri: read('MONGODB_URI'),
  jwtSecret: read('JWT_SECRET'),
  jwtExpiresIn: read('JWT_EXPIRES_IN') ?? '1d',
  rateLimits: Object.freeze({
    // Requests per 15 minutes per IP to /api/admin/* (separate from the general API limit).
    adminMax: Number.parseInt(read('ADMIN_RATE_LIMIT_MAX') ?? '600', 10),
    // Accepted website enquiries per hour per IP (POST /api/enquiries).
    enquiryMax: Number.parseInt(read('ENQUIRY_RATE_LIMIT_MAX') ?? '5', 10),
  }),
  clientUrls,
  cookie: Object.freeze({
    name: 'mi_admin_token',
    sameSite,
    // SameSite=None is only accepted by browsers together with Secure.
    secure: isProduction || sameSite === 'none',
  }),
  admin: Object.freeze({
    email: read('ADMIN_EMAIL'),
    password: read('ADMIN_PASSWORD'),
  }),
  cloudinary: Object.freeze({
    cloudName: read('CLOUDINARY_CLOUD_NAME'),
    apiKey: read('CLOUDINARY_API_KEY'),
    apiSecret: read('CLOUDINARY_API_SECRET'),
  }),
});

const MIN_JWT_SECRET_LENGTH = 32;

/**
 * Throws a single, readable error listing every missing/invalid setting
 * required to run the API server.
 */
export function assertServerConfig() {
  const problems = [];

  if (!config.mongodbUri) {
    problems.push('MONGODB_URI is not set (paste your MongoDB Atlas connection string into server/.env).');
  } else if (!/^mongodb(\+srv)?:\/\//.test(config.mongodbUri)) {
    problems.push('MONGODB_URI must start with mongodb:// or mongodb+srv://');
  }

  if (!config.jwtSecret) {
    problems.push('JWT_SECRET is not set.');
  } else if (config.jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    problems.push(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long.`);
  }

  if (!Number.isInteger(config.port) || config.port <= 0 || config.port > 65535) {
    problems.push('PORT must be a valid port number.');
  }

  if (!Number.isInteger(config.rateLimits.adminMax) || config.rateLimits.adminMax < 1) {
    problems.push('ADMIN_RATE_LIMIT_MAX must be a positive whole number.');
  }

  if (!Number.isInteger(config.rateLimits.enquiryMax) || config.rateLimits.enquiryMax < 1) {
    problems.push('ENQUIRY_RATE_LIMIT_MAX must be a positive whole number.');
  }

  if (config.isProduction && config.clientUrls.some((url) => !url.startsWith('https://'))) {
    problems.push('CLIENT_URL must use https:// in production.');
  }

  if (problems.length > 0) {
    throw new Error(`Invalid server configuration:\n  - ${problems.join('\n  - ')}`);
  }
}
