/**
 * Shapes enquiry data for admin API responses. There is no public serializer:
 * enquiries are never returned by a public endpoint.
 *
 * `version` is the document version; the dashboard sends it back with notes /
 * status changes so stale edits are rejected (409) instead of overwriting.
 */
const plain = (doc) => (typeof doc?.toObject === 'function' ? doc.toObject() : doc);

export function toAdminEnquiry(doc) {
  const e = plain(doc);
  return {
    id: String(e._id),
    customerName: e.customerName,
    phone: e.phone,
    email: e.email ?? '',
    service: e.service,
    location: e.location,
    message: e.message,
    status: e.status,
    adminNotes: e.adminNotes ?? '',
    source: e.source,
    contactedAt: e.contactedAt ?? null,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    version: e.__v ?? 0,
  };
}

/** List rows: everything the table shows, without the long message and internal notes. */
export function toAdminEnquirySummary(doc) {
  const e = plain(doc);
  return {
    id: String(e._id),
    customerName: e.customerName,
    phone: e.phone,
    email: e.email ?? '',
    service: e.service,
    location: e.location,
    status: e.status,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}

export const ADMIN_ENQUIRY_LIST_SELECT = 'customerName phone email service location status createdAt updatedAt';
