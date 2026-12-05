import { api } from './api.js';

/**
 * Public gallery API (published items only; the server enforces this).
 */

/** GET /api/gallery -> { items, pagination } */
export async function fetchGallery({ page = 1, limit = 12, category } = {}) {
  const params = { page, limit };
  if (category && category !== 'all') params.category = category;
  const { data } = await api.get('/gallery', { params });
  return data.data;
}
