import { submitEnquiry } from '../services/enquiryService.js';

export const ENQUIRY_RECEIVED_MESSAGE =
  'Thank you for contacting Modern Interia! Your enquiry has been received. Our team will get in touch with you soon.';

/**
 * POST /api/enquiries (public). Only answers with success AFTER the enquiry is
 * saved (or was already saved moments ago). A honeypot hit gets the same
 * response as a real submission, so bots cannot tell they were filtered.
 * Nothing about the stored record (id, status) is returned.
 */
export async function createEnquiry(req, res) {
  const { outcome } = await submitEnquiry(req.body);
  res.status(outcome === 'duplicate' ? 200 : 201).json({ success: true, message: ENQUIRY_RECEIVED_MESSAGE });
}
