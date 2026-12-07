/**
 * Main navigation. Business details (name, phone, email, WhatsApp, address)
 * are website settings since Phase 3G: see config/defaultSettings.js and
 * hooks/useSiteSettings.js.
 */
export const NAV_LINKS = Object.freeze([
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/projects', label: 'Projects' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
]);
