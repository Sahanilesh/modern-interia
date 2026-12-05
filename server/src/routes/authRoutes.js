import { Router } from 'express';
import { getCurrentAdmin, login, logout } from '../controllers/authController.js';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

// NOTE: there is intentionally no register/signup route. The single admin is
// created only by the server-side script `npm run init-admin`.
const router = Router();

router.post('/login', loginLimiter, login);
router.get('/me', requireAdmin, getCurrentAdmin);
router.post('/logout', logout);

export default router;
