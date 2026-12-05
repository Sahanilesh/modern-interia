import { api } from './api.js';

/**
 * Sends a contact-form enquiry to the backend.
 *
 * NOT ACTIVE YET: the POST /api/enquiries endpoint is planned for Phase 4.
 * The contact form only calls this when SITE.enquiryApiEnabled is true
 * (see src/config/site.js), so nothing is sent until the endpoint exists.
 */
export async function submitEnquiry({ name, phone, email, service, message }) {
  const { data } = await api.post('/enquiries', { name, phone, email: email || undefined, service, message });
  return data;
}
