import { api } from './api.js';

/**
 * Public testimonials API (published testimonials only; the server enforces this).
 */

/** GET /api/testimonials -> { items, pagination }. Featured testimonials come first. */
export async function fetchTestimonials({ page = 1, limit = 6, featured } = {}) {
  const params = { page, limit };
  if (featured !== undefined) params.featured = String(featured);
  const { data } = await api.get('/testimonials', { params });
  return data.data;
}
