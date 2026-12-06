/**
 * Enquiry options (value -> label).
 *
 * Service values are the slugs of the services shown on the website
 * (client/src/data/services.js) plus "other". The client copy lives in
 * client/src/config/enquiry.js; a test checks that all three stay in sync.
 */
export const ENQUIRY_SERVICES = Object.freeze([
  { value: 'home-interiors', label: 'Home Interiors' },
  { value: 'office-interiors', label: 'Office Interiors' },
  { value: 'commercial-interiors', label: 'Commercial Interiors' },
  { value: 'custom-furniture', label: 'Custom Furniture' },
  { value: 'sliding-windows', label: 'Sliding Windows' },
  { value: 'aluminium-windows', label: 'Aluminium Windows' },
  { value: 'modular-kitchens', label: 'Modular Kitchens' },
  { value: 'false-ceilings', label: 'False Ceilings' },
  { value: 'civil-renovation', label: 'Civil & Renovation Work' },
  { value: 'other', label: 'Other' },
]);

export const ENQUIRY_SERVICE_VALUES = Object.freeze(ENQUIRY_SERVICES.map((s) => s.value));

/** Lifecycle of an enquiry. "new" is the only status a visitor's submission can have. */
export const ENQUIRY_STATUSES = Object.freeze(['new', 'contacted', 'in_progress', 'converted', 'closed']);

/**
 * Enquiries in these statuses may be deleted (spam / finished). Active and
 * converted enquiries must be closed first, so a client record is never
 * removed by a single mis-click.
 */
export const DELETABLE_ENQUIRY_STATUSES = Object.freeze(['new', 'closed']);

/** Leaving "new" for any of these records when the customer was first contacted. */
export const CONTACTED_STATUSES = Object.freeze(['contacted', 'in_progress', 'converted']);

export const ENQUIRY_LIMITS = Object.freeze({
  customerName: 80,
  email: 254,
  location: 120,
  message: 2000,
  messageMin: 10,
  adminNotes: 2000,
  // A message with more links than this is treated as spam.
  maxLinks: 2,
});

export const ENQUIRY_SOURCES = Object.freeze(['website']);

/** Identical submissions (same phone, service and message) within this window are not saved twice. */
export const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
