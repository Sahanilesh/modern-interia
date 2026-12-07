import { SETTINGS_SECTION_PATHS } from '../../constants/settings.js';
import { ensureSettings, updateSettingsSection } from '../../services/settingsService.js';
import { toAdminSettings } from '../../utils/settingsSerializers.js';

const SECTION_LABELS = {
  business: 'Business information',
  homepage: 'Homepage',
  about: 'About section',
  social: 'Social media links',
  hours: 'Business hours',
  footer: 'Footer',
  seo: 'SEO settings',
  branding: 'Branding',
};

/** GET /api/admin/settings (creates the settings from the current website content if missing). */
export async function getAdminSettings(_req, res) {
  const { settings } = await ensureSettings();
  res.status(200).json({ success: true, data: { settings: toAdminSettings(settings) } });
}

/** PATCH /api/admin/settings/:section */
export async function updateAdminSettingsSection(req, res) {
  const section = SETTINGS_SECTION_PATHS[req.params.section];
  const { settings, cleanup } = await updateSettingsSection(section, req.body, req.files);
  const warnings = cleanup?.failed?.length
    ? ['The old image could not be removed from image storage. Your settings were saved correctly; the unused file can be removed later.']
    : undefined;
  res.status(200).json({ success: true, message: `${SECTION_LABELS[section]} saved.`, data: { settings: toAdminSettings(settings) }, warnings });
}
