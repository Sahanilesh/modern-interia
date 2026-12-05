import { Router } from 'express';
import {
  createAdminGalleryItem,
  deleteAdminGalleryItem,
  getAdminGalleryItem,
  listAdminGallery,
  updateAdminGalleryItem,
  updateAdminGalleryOrder,
  updateAdminGalleryStatus,
} from '../../controllers/admin/galleryAdminController.js';
import { parseGalleryForm } from '../../middleware/galleryUpload.js';
import { validate } from '../../middleware/validate.js';
import { idParamsSchema } from '../../validation/common.js';
import {
  adminGalleryListQuerySchema,
  createGalleryItemSchema,
  galleryOrderSchema,
  galleryStatusSchema,
  updateGalleryItemSchema,
} from '../../validation/gallerySchemas.js';

/**
 * /api/admin/gallery. Mounted inside routes/admin/index.js, so the admin rate
 * limiter and requireAdmin run BEFORE anything here, including file parsing:
 * unauthenticated uploads are rejected before any file is read.
 */
const router = Router();
const updateChain = [validate({ params: idParamsSchema }), parseGalleryForm, validate({ body: updateGalleryItemSchema }), updateAdminGalleryItem];

router.get('/', validate({ query: adminGalleryListQuerySchema }), listAdminGallery);
router.post('/', parseGalleryForm, validate({ body: createGalleryItemSchema }), createAdminGalleryItem);
router.get('/:id', validate({ params: idParamsSchema }), getAdminGalleryItem);
// PATCH is what the dashboard uses (same convention as projects); PUT is accepted as an alias.
// Both are partial updates: omitted fields stay unchanged.
router.patch('/:id', ...updateChain);
router.put('/:id', ...updateChain);
router.delete('/:id', validate({ params: idParamsSchema }), deleteAdminGalleryItem);
router.patch('/:id/status', validate({ params: idParamsSchema, body: galleryStatusSchema }), updateAdminGalleryStatus);
router.patch('/:id/order', validate({ params: idParamsSchema, body: galleryOrderSchema }), updateAdminGalleryOrder);

export default router;
