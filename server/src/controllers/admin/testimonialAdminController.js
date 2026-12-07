import { Testimonial } from '../../models/Testimonial.js';
import {
  buildTestimonialFilter,
  createTestimonial,
  deleteTestimonial,
  listTestimonials,
  setTestimonialFeatured,
  setTestimonialOrder,
  setTestimonialStatus,
  updateTestimonial,
} from '../../services/testimonialService.js';
import { AppError } from '../../utils/AppError.js';
import { toAdminTestimonial } from '../../utils/testimonialSerializers.js';

const respond = (res, status, message, testimonial) =>
  res.status(status).json({ success: true, message, data: { testimonial: toAdminTestimonial(testimonial) } });

/** GET /api/admin/testimonials */
export async function listAdminTestimonials(req, res) {
  const { page, limit, sort, search, status, rating, featured } = req.validated.query;
  const filter = buildTestimonialFilter({ search, status, rating, featured });
  const { items, pagination } = await listTestimonials({ filter, sort, page, limit });
  res.status(200).json({ success: true, data: { items: items.map(toAdminTestimonial), pagination } });
}

/** GET /api/admin/testimonials/:id */
export async function getAdminTestimonial(req, res) {
  const testimonial = await Testimonial.findById(req.params.id);
  if (!testimonial) throw new AppError(404, 'Testimonial not found.');
  res.status(200).json({ success: true, data: { testimonial: toAdminTestimonial(testimonial) } });
}

/** POST /api/admin/testimonials */
export async function createAdminTestimonial(req, res) {
  respond(res, 201, 'Testimonial created.', await createTestimonial(req.body));
}

/** PATCH /api/admin/testimonials/:id */
export async function updateAdminTestimonial(req, res) {
  respond(res, 200, 'Testimonial saved.', await updateTestimonial(req.params.id, req.body));
}

/** PATCH /api/admin/testimonials/:id/status */
export async function updateAdminTestimonialStatus(req, res) {
  const testimonial = await setTestimonialStatus(req.params.id, req.body.status);
  respond(res, 200, testimonial.status === 'published' ? 'Testimonial published.' : 'Testimonial moved to drafts.', testimonial);
}

/** PATCH /api/admin/testimonials/:id/featured */
export async function updateAdminTestimonialFeatured(req, res) {
  const testimonial = await setTestimonialFeatured(req.params.id, req.body.featured);
  respond(res, 200, testimonial.featured ? 'Testimonial marked as featured.' : 'Testimonial removed from featured.', testimonial);
}

/** PATCH /api/admin/testimonials/:id/order */
export async function updateAdminTestimonialOrder(req, res) {
  respond(res, 200, 'Display order updated.', await setTestimonialOrder(req.params.id, req.body.displayOrder));
}

/** DELETE /api/admin/testimonials/:id */
export async function deleteAdminTestimonial(req, res) {
  await deleteTestimonial(req.params.id);
  res.status(200).json({ success: true, message: 'Testimonial deleted.' });
}
