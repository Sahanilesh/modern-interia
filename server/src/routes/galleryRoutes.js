import { Router } from 'express';
import { listPublishedGallery } from '../controllers/galleryController.js';
import { validate } from '../middleware/validate.js';
import { publicGalleryListQuerySchema } from '../validation/gallerySchemas.js';

/** Public, read-only gallery endpoint (published items only). */
const router = Router();

router.get('/', validate({ query: publicGalleryListQuerySchema }), listPublishedGallery);

export default router;
