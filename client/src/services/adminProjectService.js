import { api } from './api.js';

/**
 * Admin projects API (/api/admin/projects). Requires the admin session cookie.
 */
const UPLOAD_TIMEOUT_MS = 120_000;

/** GET list -> { items, pagination } */
export async function fetchAdminProjects({ page = 1, limit = 12, search, category, status, sort } = {}) {
  const params = { page, limit };
  if (search) params.search = search;
  if (category) params.category = category;
  if (status) params.status = status;
  if (sort) params.sort = sort;
  const { data } = await api.get('/admin/projects', { params });
  return data.data;
}

export async function fetchAdminProject(id) {
  const { data } = await api.get(`/admin/projects/${id}`);
  return data.data.project;
}

/**
 * Sends FormData as multipart/form-data. Setting the type explicitly stops
 * Axios from JSON-encoding it; the browser then adds the multipart boundary.
 */
const multipartConfig = (onProgress) => ({
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: UPLOAD_TIMEOUT_MS,
  onUploadProgress: onProgress
    ? (event) => event.total && onProgress(Math.round((event.loaded / event.total) * 100))
    : undefined,
});

/** POST (FormData with "data" JSON + files) -> response body ({ data: { project }, warnings? }) */
export async function createAdminProject(formData, onProgress) {
  const { data } = await api.post('/admin/projects', formData, multipartConfig(onProgress));
  return data;
}

/** PATCH (FormData) -> response body */
export async function updateAdminProject(id, formData, onProgress) {
  const { data } = await api.patch(`/admin/projects/${id}`, formData, multipartConfig(onProgress));
  return data;
}

export async function setAdminProjectStatus(id, status) {
  const { data } = await api.patch(`/admin/projects/${id}/status`, { status });
  return data;
}

export async function setAdminProjectFeatured(id, featured) {
  const { data } = await api.patch(`/admin/projects/${id}/featured`, { featured });
  return data;
}

export async function deleteAdminProject(id) {
  const { data } = await api.delete(`/admin/projects/${id}`);
  return data;
}
