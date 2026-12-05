import { api } from './api.js';

export async function login({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data.data.admin;
}

export async function fetchCurrentAdmin() {
  const { data } = await api.get('/auth/me');
  return data.data.admin;
}

export async function logout() {
  await api.post('/auth/logout');
}
