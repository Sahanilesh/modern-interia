import { Router } from 'express';
import { getAdminSettings, updateAdminSettingsSection } from '../../controllers/admin/settingsAdminController.js';
import { SETTINGS_SECTION_PATHS } from '../../constants/settings.js';
import { parseSettingsForm } from '../../middleware/settingsUpload.js';
import { validate } from '../../middleware/validate.js';
import { SECTION_SCHEMAS, settingsSectionParamsSchema } from '../../validation/settingsSchemas.js';

/**
 * /api/admin/settings. Mounted inside routes/admin/index.js, so the admin rate
 * limiter and requireAdmin run BEFORE anything here, including file parsing.
 *
 *   GET   /                      all settings
 *   PATCH /business | /homepage | /about | /social | /business-hours | /footer | /seo | /branding
 */
const router = Router();

/** Validates the body with the schema of the section named in the URL. */
const validateSectionBody = (req, res, next) =>
  validate({ body: SECTION_SCHEMAS[SETTINGS_SECTION_PATHS[req.params.section]] })(req, res, next);

router.get('/', getAdminSettings);
router.patch('/:section', validate({ params: settingsSectionParamsSchema }), parseSettingsForm, validateSectionBody, updateAdminSettingsSection);

export default router;
