/**
 * Admin dashboard sections, in sidebar order.
 *
 * `ready: false` sections are not built yet: their pages show an honest
 * "Coming soon" state and never pretend to manage data. `currently` explains
 * where that content comes from today. Flip `ready` to true (and add a real
 * route in AppRoutes) when a module is implemented.
 *
 * Icons are mapped in components/admin/AdminSidebar.jsx so this file stays tiny.
 */
export const ADMIN_SECTIONS = [
  {
    key: 'overview',
    label: 'Overview',
    to: '/admin',
    end: true,
    ready: true,
  },
  {
    key: 'projects',
    label: 'Projects',
    to: '/admin/projects',
    ready: true,
    description: 'Add, edit and publish portfolio projects with photos, categories and locations.',
    currently: 'The website currently shows sample projects, clearly labelled as inspiration.',
  },
  {
    key: 'gallery',
    label: 'Gallery',
    to: '/admin/gallery',
    ready: true,
    description: 'Upload, organise and remove gallery photos by category.',
    currently: 'The gallery currently shows placeholder inspiration images.',
  },
  {
    key: 'services',
    label: 'Services',
    to: '/admin/services',
    ready: true,
    description: 'Edit the services, descriptions and images shown on the website.',
    currently: 'Published services appear on the Services page, the homepage and in the footer.',
  },
  {
    key: 'enquiries',
    label: 'Enquiries',
    to: '/admin/enquiries',
    ready: true,
    description: 'Read, track and follow up on enquiries sent through the website contact form.',
    currently: 'Enquiries sent through the website contact form are saved here.',
  },
  {
    key: 'testimonials',
    label: 'Testimonials',
    to: '/admin/testimonials',
    ready: true,
    description: 'Publish genuine client testimonials with their permission.',
    currently: 'Published testimonials appear on the homepage. With none published, the homepage shows no testimonials section.',
  },
  {
    key: 'settings',
    label: 'Settings',
    to: '/admin/settings',
    ready: true,
    description: 'Update business details, homepage and About content, hours, social links, SEO and branding.',
    currently: 'Business details and website content are edited here and shown on the website straight away.',
  },
];

/** Finds the section for a URL path such as "/admin/projects" (falls back to Overview). */
export function findAdminSection(pathname) {
  const segment = pathname.replace(/^\/admin\/?/, '').split('/')[0];
  return ADMIN_SECTIONS.find((section) => section.key === segment) ?? ADMIN_SECTIONS[0];
}

/** Finds a not-yet-built section by its URL segment (e.g. "projects"), or undefined. */
export function findComingSoonSection(segment) {
  return ADMIN_SECTIONS.find((section) => section.key === segment && !section.ready);
}
