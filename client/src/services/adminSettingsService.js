import { api } from './api.js';

/**
 * Admin website settings API (/api/admin/settings). Requires the admin session.
 * URL segments: business, homepage, about, social, business-hours, footer, seo, branding.
 */
const UPLOAD_TIMEOUT_MS = 120_000;

export async function fetchAdminSettings() {
  const { data } = await api.get('/admin/settings');
  return data.data.settings;
}

/**
 * Saves one section. `files` ({ logo: File, ... }) are sent as multipart with a
 * "data" JSON part; without files, plain JSON is sent.
 * Resolves with the response body ({ message, data: { settings }, warnings? }).
 */
export async function saveAdminSettingsSection(segment, values, files = {}, onProgress) {
  const entries = Object.entries(files).filter(([, file]) => file);
  if (entries.length === 0) {
    const { data } = await api.patch(`/admin/settings/${segment}`, values);
    return data;
  }
  const form = new FormData();
  form.append('data', JSON.stringify(values));
  for (const [field, file] of entries) form.append(field, file);
  const { data } = await api.patch(`/admin/settings/${segment}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress: onProgress ? (event) => event.total && onProgress(Math.round((event.loaded / event.total) * 100)) : undefined,
  });
  return data;
}
