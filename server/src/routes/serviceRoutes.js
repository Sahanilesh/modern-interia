import { Router } from 'express';
import { listPublishedServices } from '../controllers/serviceController.js';
import { validate } from '../middleware/validate.js';
import { publicServiceListQuerySchema } from '../validation/serviceSchemas.js';

/** Public, read-only services endpoint (published services only). */
const router = Router();

router.get('/', validate({ query: publicServiceListQuerySchema }), listPublishedServices);

export default router;
