import axios from 'axios';

const DEFAULT_API_URL = 'http://localhost:5000/api';

export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

/**
 * Shared Axios instance for every backend call.
 * withCredentials lets the browser send/receive the HTTP-only auth cookie.
 * The token itself is never visible to JavaScript and never stored in localStorage.
 */
export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

/** Turns any Axios/network error into a short message suitable for the UI. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (error?.request && !error.response) return 'Cannot reach the server. Please check your connection.';
  return fallback;
}
