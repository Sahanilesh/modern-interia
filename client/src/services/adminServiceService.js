import { invalidatePublishedServices } from '../hooks/usePublishedServices.js';
import { api } from './api.js';

/**
 * Admin business-services API (/api/admin/services). Requires the admin session cookie.
 * Every write clears the public services cache, so the website pages show the
 * change straight away in this browser.
 */
const UPLOAD_TIMEOUT_MS = 120_000;

const write = async (request) => {
  const { data } = await request;
  invalidatePublishedServices();
  return data;
};

/** GET list -> { items, pagination } */
export async function fetchAdminServices({ page = 1, limit = 12, search, status, featured, sort } = {}) {
  const params = { page, limit };
  if (search) params.search = search;
  if (status) params.status = status;
  if (featured) params.featured = featured;
  if (sort) params.sort = sort;
  const { data } = await api.get('/admin/services', { params });
  return data.data;
}

export async function fetchAdminService(id) {
  const { data } = await api.get(`/admin/services/${id}`);
  return data.data.service;
}

/** FormData must be sent as multipart/form-data (the browser adds the boundary). */
const multipartConfig = (onProgress) => ({
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: UPLOAD_TIMEOUT_MS,
  onUploadProgress: onProgress
    ? (event) => event.total && onProgress(Math.round((event.loaded / event.total) * 100))
    : undefined,
});

/** POST (FormData: "data" JSON + optional "image" file) -> response body ({ data: { service } }) */
export const createAdminService = (formData, onProgress) => write(api.post('/admin/services', formData, multipartConfig(onProgress)));

/** PATCH (FormData; include "image" only to replace it) -> response body ({ data: { service }, warnings? }) */
export const updateAdminService = (id, formData, onProgress) =>
  write(api.patch(`/admin/services/${id}`, formData, multipartConfig(onProgress)));

export const setAdminServiceStatus = (id, status) => write(api.patch(`/admin/services/${id}/status`, { status }));
export const setAdminServiceFeatured = (id, featured) => write(api.patch(`/admin/services/${id}/featured`, { featured }));
export const deleteAdminService = (id) => write(api.delete(`/admin/services/${id}`));
