import { api } from './api.js';

/**
 * Public business-services API (published services only; the server enforces this).
 * Named like every other API module here (<module>Service.js).
 */

/** GET /api/services -> [service], ordered by display order then title. */
export async function fetchServices() {
  const { data } = await api.get('/services');
  return data.data.items;
}
