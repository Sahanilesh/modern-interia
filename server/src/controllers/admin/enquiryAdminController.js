import {
  buildEnquiryFilter,
  deleteEnquiry,
  getEnquiry,
  listEnquiries,
  setEnquiryNotes,
  setEnquiryStatus,
} from '../../services/enquiryService.js';
import { ADMIN_ENQUIRY_LIST_SELECT, toAdminEnquiry, toAdminEnquirySummary } from '../../utils/enquirySerializers.js';

const STATUS_MESSAGES = {
  new: 'Enquiry marked as new.',
  contacted: 'Enquiry marked as contacted.',
  in_progress: 'Enquiry moved to in progress.',
  converted: 'Enquiry marked as converted.',
  closed: 'Enquiry closed.',
};

/** GET /api/admin/enquiries */
export async function listAdminEnquiries(req, res) {
  const { page, limit, sort, search, status, service, from, to } = req.validated.query;
  const filter = buildEnquiryFilter({ search, status, service, from, to });
  const { items, pagination } = await listEnquiries({ filter, sort, page, limit, select: ADMIN_ENQUIRY_LIST_SELECT });
  res.status(200).json({ success: true, data: { items: items.map(toAdminEnquirySummary), pagination } });
}

/** GET /api/admin/enquiries/:id */
export async function getAdminEnquiry(req, res) {
  const enquiry = await getEnquiry(req.params.id);
  res.status(200).json({ success: true, data: { enquiry: toAdminEnquiry(enquiry) } });
}

/** PATCH /api/admin/enquiries/:id/status */
export async function updateAdminEnquiryStatus(req, res) {
  const enquiry = await setEnquiryStatus(req.params.id, req.body.status, req.body.version);
  res.status(200).json({ success: true, message: STATUS_MESSAGES[enquiry.status], data: { enquiry: toAdminEnquiry(enquiry) } });
}

/** PATCH /api/admin/enquiries/:id/notes */
export async function updateAdminEnquiryNotes(req, res) {
  const enquiry = await setEnquiryNotes(req.params.id, req.body.adminNotes, req.body.version);
  res.status(200).json({ success: true, message: 'Notes saved.', data: { enquiry: toAdminEnquiry(enquiry) } });
}

/** DELETE /api/admin/enquiries/:id (new or closed enquiries only) */
export async function deleteAdminEnquiry(req, res) {
  await deleteEnquiry(req.params.id);
  res.status(200).json({ success: true, message: 'Enquiry deleted.' });
}
