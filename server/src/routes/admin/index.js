import { Router } from 'express';
import { getOverview } from '../../controllers/admin/overviewController.js';
import { adminLimiter } from '../../middleware/rateLimiters.js';
import { requireAdmin } from '../../middleware/requireAdmin.js';
import enquiryAdminRoutes from './enquiryAdminRoutes.js';
import galleryAdminRoutes from './galleryAdminRoutes.js';
import projectAdminRoutes from './projectAdminRoutes.js';
import serviceAdminRoutes from './serviceAdminRoutes.js';
import settingsAdminRoutes from './settingsAdminRoutes.js';
import testimonialAdminRoutes from './testimonialAdminRoutes.js';

/**
 * Central router for every admin-only endpoint, mounted at /api/admin.
 *
 * Protection is applied ONCE here, for all routes below:
 *   1. adminLimiter  - dedicated rate limit (runs before auth, so probing is throttled)
 *   2. requireAdmin  - valid, non-revoked session cookie required (sets req.admin)
 * verifyOrigin (CSRF defence for POST/PUT/PATCH/DELETE) already runs for all of /api in app.js.
 *
 * Add future admin modules here, e.g.:
 *   router.use('/projects', projectAdminRoutes);
 * Never mount admin routes anywhere else.
 */
const router = Router();

router.use(adminLimiter, requireAdmin);

router.get('/overview', getOverview);
router.use('/projects', projectAdminRoutes);
router.use('/gallery', galleryAdminRoutes);
router.use('/enquiries', enquiryAdminRoutes);
router.use('/testimonials', testimonialAdminRoutes);
router.use('/services', serviceAdminRoutes);
router.use('/settings', settingsAdminRoutes);

export default router;
