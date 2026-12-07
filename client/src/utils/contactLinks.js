import { normalizePhone } from '../config/enquiry.js';

/*
 * Contact links built from the website settings (business details).
 * Components get the current details from useBusinessContact()
 * (hooks/useSiteSettings.js); these helpers only build the URLs.
 */

/** tel: link for a phone number as typed in the settings ("+91 99877 60654"). */
export function telHref(phone) {
  const normalized = normalizePhone(String(phone ?? ''));
  return `tel:${normalized ?? String(phone ?? '').replace(/[^\d+]/g, '')}`;
}

export function mailtoHref(email, { subject, body = '' } = {}) {
  const params = new URLSearchParams();
  params.set('subject', subject);
  if (body) params.set('body', body);
  // URLSearchParams encodes spaces as "+", which some mail apps show literally.
  return `mailto:${email}?${params.toString().replace(/\+/g, '%20')}`;
}

/** wa.me link for the business WhatsApp number, with a pre-filled message. */
export function whatsappHref(number, message) {
  const normalized = normalizePhone(String(number ?? ''));
  const digits = (normalized ?? String(number ?? '')).replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const defaultWhatsAppMessage = (businessName) =>
  `Hello ${businessName}, I would like to discuss an interior project. Please share more details.`;

export const defaultEmailSubject = (businessName) => `Interior enquiry - ${businessName}`;

/** "Shop 4, Link Road, Mumbai, Maharashtra 400053, India" (empty parts are skipped). */
export function formatAddress({ businessAddress, city, state, postalCode, country }) {
  const region = [state, postalCode].filter(Boolean).join(' ');
  return [businessAddress, city, region, country].filter(Boolean).join(', ');
}

/** Turns contact-form values into a readable enquiry message (WhatsApp / email fallback). */
export function formatEnquiryMessage({ customerName, phone, email, serviceLabel, location, message }, businessName) {
  return [
    `Hello ${businessName}, I would like to make an enquiry.`,
    '',
    `Name: ${customerName}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : null,
    `Service: ${serviceLabel}`,
    location ? `Location: ${location}` : null,
    '',
    message,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

/**
 * Admin follow-up: opens a WhatsApp chat with a CUSTOMER (not the business).
 * `phone` is the stored, normalised number (+919876543210). The message is
 * only pre-filled: the admin reviews it and presses send in WhatsApp.
 * Returns null if the number is not usable.
 */
export function customerWhatsappHref(phone, message = '') {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

/** tel: link for a stored customer number. */
export const customerTelHref = (phone) => `tel:${String(phone ?? '').replace(/[^\d+]/g, '')}`;
