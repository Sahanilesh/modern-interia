import { api } from './api.js';

/**
 * Admin testimonials API (/api/admin/testimonials). Requires the admin session cookie.
 * Write calls resolve with the response body: { message, data: { testimonial } }.
 */

/** GET list -> { items, pagination } */
export async function fetchAdminTestimonials({ page = 1, limit = 12, search, status, rating, featured, sort } = {}) {
  const params = { page, limit };
  if (search) params.search = search;
  if (status) params.status = status;
  if (rating) params.rating = rating;
  if (featured) params.featured = featured;
  if (sort) params.sort = sort;
  const { data } = await api.get('/admin/testimonials', { params });
  return data.data;
}

export async function fetchAdminTestimonial(id) {
  const { data } = await api.get(`/admin/testimonials/${id}`);
  return data.data.testimonial;
}

export async function createAdminTestimonial(values) {
  const { data } = await api.post('/admin/testimonials', values);
  return data;
}

/** PATCH: send only the fields to change. */
export async function updateAdminTestimonial(id, values) {
  const { data } = await api.patch(`/admin/testimonials/${id}`, values);
  return data;
}

export async function setAdminTestimonialStatus(id, status) {
  const { data } = await api.patch(`/admin/testimonials/${id}/status`, { status });
  return data;
}

export async function setAdminTestimonialFeatured(id, featured) {
  const { data } = await api.patch(`/admin/testimonials/${id}/featured`, { featured });
  return data;
}

export async function deleteAdminTestimonial(id) {
  const { data } = await api.delete(`/admin/testimonials/${id}`);
  return data;
}
