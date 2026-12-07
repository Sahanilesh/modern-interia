import { Router } from 'express';
import adminRoutes from './admin/index.js';
import authRoutes from './authRoutes.js';
import enquiryRoutes from './enquiryRoutes.js';
import galleryRoutes from './galleryRoutes.js';
import healthRoutes from './healthRoutes.js';
import projectRoutes from './projectRoutes.js';
import serviceRoutes from './serviceRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import testimonialRoutes from './testimonialRoutes.js';

const router = Router();

// Public routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/gallery', galleryRoutes);
router.use('/enquiries', enquiryRoutes);
router.use('/testimonials', testimonialRoutes);
router.use('/services', serviceRoutes);
router.use('/settings', settingsRoutes);

// Admin-only routes: protected once, at router level (see routes/admin/index.js)
router.use('/admin', adminRoutes);

export default router;
