import { Router } from 'express';
import { getPublicSettings } from '../controllers/settingsController.js';

/** Public, read-only website settings. Other methods fall through to 404. */
const router = Router();

router.get('/', getPublicSettings);

export default router;
