import { Router } from 'express';
import {
  createAdminProject,
  deleteAdminProject,
  getAdminProject,
  listAdminProjects,
  updateAdminProject,
  updateAdminProjectFeatured,
  updateAdminProjectStatus,
} from '../../controllers/admin/projectAdminController.js';
import { parseProjectForm } from '../../middleware/projectUpload.js';
import { validate } from '../../middleware/validate.js';
import { idParamsSchema } from '../../validation/common.js';
import {
  adminProjectListQuerySchema,
  createProjectSchema,
  projectFeaturedSchema,
  projectStatusSchema,
  updateProjectSchema,
} from '../../validation/projectSchemas.js';

/**
 * /api/admin/projects. Mounted inside routes/admin/index.js, so the admin rate
 * limiter and requireAdmin run BEFORE anything here, including file parsing:
 * unauthenticated uploads are rejected before any file is read.
 */
const router = Router();

router.get('/', validate({ query: adminProjectListQuerySchema }), listAdminProjects);
router.post('/', parseProjectForm, validate({ body: createProjectSchema }), createAdminProject);
router.get('/:id', validate({ params: idParamsSchema }), getAdminProject);
router.patch('/:id', validate({ params: idParamsSchema }), parseProjectForm, validate({ body: updateProjectSchema }), updateAdminProject);
router.delete('/:id', validate({ params: idParamsSchema }), deleteAdminProject);
router.patch('/:id/status', validate({ params: idParamsSchema, body: projectStatusSchema }), updateAdminProjectStatus);
router.patch('/:id/featured', validate({ params: idParamsSchema, body: projectFeaturedSchema }), updateAdminProjectFeatured);

export default router;
