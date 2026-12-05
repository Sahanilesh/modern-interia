import { api } from './api.js';

/**
 * Public project API (published projects only; the server enforces this).
 */

/** GET /api/projects -> { items, pagination } */
export async function fetchProjects({ page = 1, limit = 9, category, search, sort } = {}) {
  const params = { page, limit };
  if (category && category !== 'all') params.category = category;
  if (search) params.search = search;
  if (sort) params.sort = sort;
  const { data } = await api.get('/projects', { params });
  return data.data;
}

/** GET /api/projects/featured -> items[] */
export async function fetchFeaturedProjects(limit = 4) {
  const { data } = await api.get('/projects/featured', { params: { limit } });
  return data.data.items;
}

/** GET /api/projects/:slug -> project (rejects with a 404 response if not published) */
export async function fetchProjectBySlug(slug) {
  const { data } = await api.get(`/projects/${encodeURIComponent(slug)}`);
  return data.data.project;
}
