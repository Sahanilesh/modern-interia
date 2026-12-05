import { api } from './api.js';

/** GET /api/health. Resolves with the body even when the API reports 503 (degraded). */
export async function fetchHealth() {
  const { data } = await api.get('/health', { validateStatus: (s) => s === 200 || s === 503 });
  return data;
}
