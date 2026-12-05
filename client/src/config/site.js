/** Public business information used across the site. No secrets here. */
export const SITE = Object.freeze({
  name: 'Modern Interia',
  tagline: 'Transforming Spaces. Creating Experiences.',
  location: 'Mumbai, Maharashtra, India',
  city: 'Mumbai',
  phoneDisplay: '+91 99877 60654',
  phoneE164: '+919987760654',
  whatsappNumber: '919987760654', // digits only, used by wa.me links
  email: 'moderninteria2001@gmail.com',
  defaultWhatsAppMessage:
    'Hello Modern Interia, I would like to discuss an interior project. Please share more details.',
  /**
   * The enquiry API (POST /api/enquiries) is built in Phase 4. Until then the
   * contact form validates input but does NOT submit it; it offers WhatsApp and
   * email hand-off instead. Set to true once the endpoint exists.
   */
  enquiryApiEnabled: false,
});

export const NAV_LINKS = Object.freeze([
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/projects', label: 'Projects' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
]);
