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

/** Turns contact-form values into a readable enquiry message. */
export function formatEnquiryMessage({ name, phone, email, serviceLabel, message }) {
  return [
    'Hello Modern Interia, I would like to make an enquiry.',
    '',
    `Name: ${name}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : null,
    `Service: ${serviceLabel}`,
    '',
    message,
  ]
    .filter((line) => line !== null)
    .join('\n');
}
