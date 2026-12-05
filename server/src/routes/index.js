import { Router } from 'express';
import adminRoutes from './admin/index.js';
import authRoutes from './authRoutes.js';
import healthRoutes from './healthRoutes.js';

const router = Router();

// Public routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);

// Admin-only routes: protected once, at router level (see routes/admin/index.js)
router.use('/admin', adminRoutes);

export default router;
