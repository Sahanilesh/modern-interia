import { Router } from 'express';
import { getPublishedProject, listFeaturedProjects, listPublishedProjects } from '../controllers/projectController.js';
import { validate } from '../middleware/validate.js';
import {
  featuredProjectsQuerySchema,
  publicProjectListQuerySchema,
  slugParamsSchema,
} from '../validation/projectSchemas.js';

/** Public, read-only project endpoints (published projects only). */
const router = Router();

router.get('/', validate({ query: publicProjectListQuerySchema }), listPublishedProjects);
// Declared before /:slug so "featured" is never treated as a slug.
router.get('/featured', validate({ query: featuredProjectsQuerySchema }), listFeaturedProjects);
router.get('/:slug', validate({ params: slugParamsSchema }), getPublishedProject);

export default router;
