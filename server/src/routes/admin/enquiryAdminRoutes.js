import { Router } from 'express';
import {
  deleteAdminEnquiry,
  getAdminEnquiry,
  listAdminEnquiries,
  updateAdminEnquiryNotes,
  updateAdminEnquiryStatus,
} from '../../controllers/admin/enquiryAdminController.js';
import { validate } from '../../middleware/validate.js';
import { idParamsSchema } from '../../validation/common.js';
import { adminEnquiryListQuerySchema, enquiryNotesSchema, enquiryStatusSchema } from '../../validation/enquirySchemas.js';

/**
 * /api/admin/enquiries. Mounted inside routes/admin/index.js, so the admin
 * rate limiter and requireAdmin run before anything here.
 * There is no create/edit of customer details: those come only from the website form.
 */
const router = Router();

router.get('/', validate({ query: adminEnquiryListQuerySchema }), listAdminEnquiries);
router.get('/:id', validate({ params: idParamsSchema }), getAdminEnquiry);
router.patch('/:id/status', validate({ params: idParamsSchema, body: enquiryStatusSchema }), updateAdminEnquiryStatus);
router.patch('/:id/notes', validate({ params: idParamsSchema, body: enquiryNotesSchema }), updateAdminEnquiryNotes);
router.delete('/:id', validate({ params: idParamsSchema }), deleteAdminEnquiry);

export default router;
