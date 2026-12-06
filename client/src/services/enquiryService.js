import { api } from './api.js';

/**
 * POST /api/enquiries: sends a contact-form enquiry.
 * Resolves only after the server has SAVED it, with { success, message }.
 * `website` is the hidden honeypot field (empty for real visitors).
 */
export async function submitEnquiry({ customerName, phone, email, service, location, message, website }) {
  const { data } = await api.post('/enquiries', {
    customerName,
    phone,
    email: email || undefined,
    service,
    location,
    message,
    website: website || undefined,
  });
  return data;
}
