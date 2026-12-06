import { SITE } from '../config/site.js';

export const telHref = () => `tel:${SITE.phoneE164}`;

export function mailtoHref({ subject = 'Interior enquiry - Modern Interia', body = '' } = {}) {
  const params = new URLSearchParams();
  params.set('subject', subject);
  if (body) params.set('body', body);
  // URLSearchParams encodes spaces as "+", which some mail apps show literally.
  return `mailto:${SITE.email}?${params.toString().replace(/\+/g, '%20')}`;
}

export function whatsappHref(message = SITE.defaultWhatsAppMessage) {
  return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/** Turns contact-form values into a readable enquiry message (WhatsApp / email fallback). */
export function formatEnquiryMessage({ customerName, phone, email, serviceLabel, location, message }) {
  return [
    'Hello Modern Interia, I would like to make an enquiry.',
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
