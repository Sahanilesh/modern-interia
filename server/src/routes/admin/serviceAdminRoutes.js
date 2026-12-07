import { Router } from 'express';
import {
  createAdminService,
  deleteAdminService,
  getAdminService,
  listAdminServices,
  updateAdminService,
  updateAdminServiceFeatured,
  updateAdminServiceOrder,
  updateAdminServiceStatus,
} from '../../controllers/admin/serviceAdminController.js';
import { parseServiceForm } from '../../middleware/serviceUpload.js';
import { validate } from '../../middleware/validate.js';
import { idParamsSchema } from '../../validation/common.js';
import {
  adminServiceListQuerySchema,
  createServiceSchema,
  serviceFeaturedSchema,
  serviceOrderSchema,
  serviceStatusSchema,
  updateServiceSchema,
} from '../../validation/serviceSchemas.js';

/**
 * /api/admin/services. Mounted inside routes/admin/index.js, so the admin rate
 * limiter and requireAdmin run BEFORE anything here, including file parsing:
 * unauthenticated uploads are rejected before any file is read.
 */
const router = Router();
const withId = (body) => validate({ params: idParamsSchema, body });

router.get('/', validate({ query: adminServiceListQuerySchema }), listAdminServices);
router.post('/', parseServiceForm, validate({ body: createServiceSchema }), createAdminService);
router.get('/:id', validate({ params: idParamsSchema }), getAdminService);
router.patch('/:id', validate({ params: idParamsSchema }), parseServiceForm, validate({ body: updateServiceSchema }), updateAdminService);
router.delete('/:id', validate({ params: idParamsSchema }), deleteAdminService);
router.patch('/:id/status', withId(serviceStatusSchema), updateAdminServiceStatus);
router.patch('/:id/featured', withId(serviceFeaturedSchema), updateAdminServiceFeatured);
router.patch('/:id/order', withId(serviceOrderSchema), updateAdminServiceOrder);

export default router;
