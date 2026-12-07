import { listTestimonials, PUBLIC_TESTIMONIAL_SORT } from '../services/testimonialService.js';
import { PUBLIC_TESTIMONIAL_SELECT, toPublicTestimonial } from '../utils/testimonialSerializers.js';

/*
 * Public testimonials endpoint. The filter is pinned to status: 'published'
 * and built only from validated values, so drafts can never be returned.
 */

/** GET /api/testimonials?page&limit&featured */
export async function listPublishedTestimonials(req, res) {
  const { page, limit, featured } = req.validated.query;
  const filter = { status: 'published' };
  if (featured !== undefined) filter.featured = featured;
  const { items, pagination } = await listTestimonials({
    filter,
    sort: PUBLIC_TESTIMONIAL_SORT,
    page,
    limit,
    select: PUBLIC_TESTIMONIAL_SELECT,
  });
  res.status(200).json({ success: true, data: { items: items.map(toPublicTestimonial), pagination } });
}
