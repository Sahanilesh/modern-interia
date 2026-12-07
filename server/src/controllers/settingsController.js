import { DEFAULT_SETTINGS } from '../data/defaultSettings.js';
import { findSettings } from '../services/settingsService.js';
import { toPublicSettings } from '../utils/settingsSerializers.js';

/**
 * GET /api/settings: public, read-only website settings.
 * Never creates anything: before the settings exist, the built-in defaults
 * (the website's original content) are returned.
 */
export async function getPublicSettings(_req, res) {
  const settings = await findSettings();
  res.status(200).json({ success: true, data: { settings: toPublicSettings(settings ?? DEFAULT_SETTINGS) } });
}
