import { Router } from 'express';
import { listPublishedTestimonials } from '../controllers/testimonialController.js';
import { validate } from '../middleware/validate.js';
import { publicTestimonialListQuerySchema } from '../validation/testimonialSchemas.js';

/** Public, read-only testimonials endpoint (published testimonials only). */
const router = Router();

router.get('/', validate({ query: publicTestimonialListQuerySchema }), listPublishedTestimonials);

export default router;
