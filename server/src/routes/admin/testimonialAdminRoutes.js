import { Router } from 'express';
import {
  createAdminTestimonial,
  deleteAdminTestimonial,
  getAdminTestimonial,
  listAdminTestimonials,
  updateAdminTestimonial,
  updateAdminTestimonialFeatured,
  updateAdminTestimonialOrder,
  updateAdminTestimonialStatus,
} from '../../controllers/admin/testimonialAdminController.js';
import { validate } from '../../middleware/validate.js';
import { idParamsSchema } from '../../validation/common.js';
import {
  adminTestimonialListQuerySchema,
  createTestimonialSchema,
  testimonialFeaturedSchema,
  testimonialOrderSchema,
  testimonialStatusSchema,
  updateTestimonialSchema,
} from '../../validation/testimonialSchemas.js';

/**
 * /api/admin/testimonials. Mounted inside routes/admin/index.js, so the admin
 * rate limiter and requireAdmin run before anything here. JSON only (no uploads).
 */
const router = Router();
const withId = (body) => validate({ params: idParamsSchema, body });

router.get('/', validate({ query: adminTestimonialListQuerySchema }), listAdminTestimonials);
router.post('/', validate({ body: createTestimonialSchema }), createAdminTestimonial);
router.get('/:id', validate({ params: idParamsSchema }), getAdminTestimonial);
router.patch('/:id', withId(updateTestimonialSchema), updateAdminTestimonial);
router.delete('/:id', validate({ params: idParamsSchema }), deleteAdminTestimonial);
router.patch('/:id/status', withId(testimonialStatusSchema), updateAdminTestimonialStatus);
router.patch('/:id/featured', withId(testimonialFeaturedSchema), updateAdminTestimonialFeatured);
router.patch('/:id/order', withId(testimonialOrderSchema), updateAdminTestimonialOrder);

export default router;
