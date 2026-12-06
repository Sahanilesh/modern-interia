import { api } from './api.js';

/**
 * GET /api/admin/overview (admin session required).
 * Resolves with { admin, system: { databaseName, imageStorageConfigured }, modules: [...],
 *   enquiries: { total, byStatus, recent, trend } }.
 */
export async function fetchAdminOverview() {
  const { data } = await api.get('/admin/overview');
  return data.data;
}
