import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { noStore } from './middleware/noStore.js';
import { notFound } from './middleware/notFound.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { verifyOrigin } from './middleware/verifyOrigin.js';
import apiRoutes from './routes/index.js';

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (no Origin header) and our own frontend(s).
    if (!origin || config.clientUrls.includes(origin)) return callback(null, true);
    const error = new Error(`Origin ${origin} is not allowed by CORS.`);
    error.name = 'CorsError';
    return callback(error);
  },
  credentials: true, // required so the browser sends/receives the auth cookie
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type'],
  maxAge: 600,
};

export function createApp() {
  const app = express();

  // Behind a hosting proxy (Render, Railway, Nginx...) this makes req.ip and
  // req.secure correct, which rate limiting and secure cookies rely on.
  if (config.isProduction) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());
  // Auth and admin responses are never cached (see middleware/noStore.js).
  // Registered before CORS so that rejected-origin (403) responses carry it too.
  app.use(['/api/auth', '/api/admin'], noStore);
  app.use(cors(corsOptions));
  if (!config.isTest) app.use(morgan(config.isProduction ? 'combined' : 'dev'));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  // Friendly reply for the bare API address (the API has no web page).
  app.get('/', (req, res) => {
    res.json({
      success: true,
      service: 'modern-interia-api',
      message: 'Modern Interia API is running',
      health: '/api/health',
    });
  });

  app.use('/api', apiLimiter, verifyOrigin, apiRoutes);

  app.use('/api', notFound);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
