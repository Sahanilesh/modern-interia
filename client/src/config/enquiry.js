/**
 * Enquiry options and rules shared by the contact form and the admin dashboard.
 *
 * Plain ESM with no imports on purpose: a server test loads this file and
 * checks it matches server/src/constants/enquiry.js and the slugs of the
 * initial services (server/src/data/initialServices.js). Services added later
 * in the dashboard are not in this list: enquiries for them use "Other".
 */
export const ENQUIRY_SERVICE_OPTIONS = [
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
];

/** In lifecycle order. `tone` picks the badge colour in the dashboard. */
export const ENQUIRY_STATUS_OPTIONS = [
  { value: 'new', label: 'New', tone: 'new' },
  { value: 'contacted', label: 'Contacted', tone: 'active' },
  { value: 'in_progress', label: 'In progress', tone: 'active' },
  { value: 'converted', label: 'Converted', tone: 'good' },
  { value: 'closed', label: 'Closed', tone: 'muted' },
];

/** Only these can be deleted; others must be closed first (the server enforces this too). */
export const DELETABLE_ENQUIRY_STATUSES = ['new', 'closed'];

export const ENQUIRY_LIMITS = {
  customerName: 80,
  email: 254,
  location: 120,
  message: 2000,
  messageMin: 10,
  adminNotes: 2000,
};

export const getEnquiryServiceLabel = (value) =>
  ENQUIRY_SERVICE_OPTIONS.find((option) => option.value === value)?.label ?? value;

export const getEnquiryStatusLabel = (value) =>
  ENQUIRY_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value;

/**
 * Same rules as server/src/utils/phone.js:
 *   Indian mobile (optional +91 / 91 / 0 prefix) -> +91XXXXXXXXXX
 *   International number with a leading + (8-15 digits) -> +digits
 * Returns null when the number is not valid.
 */
export function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  const compact = value.trim().replace(/[\s\-().]/g, '');
  if (compact.length > 20) return null;

  const indian = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(compact);
  if (indian) return `+91${indian[1]}`;

  if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact;
  return null;
}

/** +919876543210 -> "+91 98765 43210"; other numbers are shown as stored. */
export function formatPhone(phone) {
  const indian = /^\+91(\d{5})(\d{5})$/.exec(phone ?? '');
  return indian ? `+91 ${indian[1]} ${indian[2]}` : (phone ?? '');
}
