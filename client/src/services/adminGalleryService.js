import { api } from './api.js';

/**
 * Admin gallery API (/api/admin/gallery). Requires the admin session cookie.
 */
const UPLOAD_TIMEOUT_MS = 120_000;

/** GET list -> { items, pagination } */
export async function fetchAdminGallery({ page = 1, limit = 12, search, category, status, sort } = {}) {
  const params = { page, limit };
  if (search) params.search = search;
  if (category) params.category = category;
  if (status) params.status = status;
  if (sort) params.sort = sort;
  const { data } = await api.get('/admin/gallery', { params });
  return data.data;
}

export async function fetchAdminGalleryItem(id) {
  const { data } = await api.get(`/admin/gallery/${id}`);
  return data.data.item;
}

/** FormData must be sent as multipart/form-data (the browser adds the boundary). */
const multipartConfig = (onProgress) => ({
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: UPLOAD_TIMEOUT_MS,
  onUploadProgress: onProgress
    ? (event) => event.total && onProgress(Math.round((event.loaded / event.total) * 100))
    : undefined,
});

/** POST (FormData: "data" JSON + "image" file) -> response body ({ data: { item } }) */
export async function createAdminGalleryItem(formData, onProgress) {
  const { data } = await api.post('/admin/gallery', formData, multipartConfig(onProgress));
  return data;
}

/** PATCH (FormData; include "image" only to replace it) -> response body ({ data: { item }, warnings? }) */
export async function updateAdminGalleryItem(id, formData, onProgress) {
  const { data } = await api.patch(`/admin/gallery/${id}`, formData, multipartConfig(onProgress));
  return data;
}

export async function setAdminGalleryStatus(id, status) {
  const { data } = await api.patch(`/admin/gallery/${id}/status`, { status });
  return data;
}

export async function deleteAdminGalleryItem(id) {
  const { data } = await api.delete(`/admin/gallery/${id}`);
  return data;
}
