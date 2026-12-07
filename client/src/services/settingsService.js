import { api } from './api.js';

/** GET /api/settings -> public website settings (read-only). */
export async function fetchPublicSettings() {
  const { data } = await api.get('/settings');
  return data.data.settings;
}
