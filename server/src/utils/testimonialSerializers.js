/**
 * Shapes testimonial data for API responses.
 * Public responses contain only what the website displays: never status,
 * permission flags, display order, timestamps or version numbers.
 */
const plain = (item) => (typeof item?.toObject === 'function' ? item.toObject() : item);

export function toAdminTestimonial(item) {
  const { _id, __v, ...rest } = plain(item);
  return { id: String(_id), ...rest };
}

export function toPublicTestimonial(item) {
  const t = plain(item);
  return {
    id: String(t._id),
    customerName: t.customerName,
    designation: t.designation ?? '',
    review: t.review,
    rating: t.rating,
    projectType: t.projectType ?? '',
    location: t.location ?? '',
    featured: Boolean(t.featured),
  };
}

/** Fields needed for the public listing. */
export const PUBLIC_TESTIMONIAL_SELECT = 'customerName designation review rating projectType location featured';
