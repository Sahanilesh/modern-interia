import { api } from './api.js';

/** Admin enquiry API (/api/admin/enquiries). Requires the admin session cookie. */

/**
 * GET list -> { items, pagination }.
 * `from` / `to` are "YYYY-MM-DD" days in the admin's local time zone; they are
 * sent as the start of the first day and the end of the last day.
 */
export async function fetchAdminEnquiries({ page = 1, limit = 20, search, status, service, from, to } = {}) {
  const params = { page, limit };
  if (search) params.search = search;
  if (status) params.status = status;
  if (service) params.service = service;
  if (from) params.from = new Date(`${from}T00:00:00`).toISOString();
  if (to) params.to = new Date(`${to}T23:59:59.999`).toISOString();
  const { data } = await api.get('/admin/enquiries', { params });
  return data.data;
}

export async function fetchAdminEnquiry(id) {
  const { data } = await api.get(`/admin/enquiries/${id}`);
  return data.data.enquiry;
}

/** -> response body ({ message, data: { enquiry } }) */
export async function setAdminEnquiryStatus(id, status, version) {
  const { data } = await api.patch(`/admin/enquiries/${id}/status`, { status, version });
  return data;
}

/** `version` must be the version the notes were loaded with (409 if changed since). */
export async function saveAdminEnquiryNotes(id, adminNotes, version) {
  const { data } = await api.patch(`/admin/enquiries/${id}/notes`, { adminNotes, version });
  return data;
}

export async function deleteAdminEnquiry(id) {
  const { data } = await api.delete(`/admin/enquiries/${id}`);
  return data;
}
