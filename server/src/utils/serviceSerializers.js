/**
 * Shapes service data for API responses.
 * Public responses never include internal fields (status, publicId, display
 * order, timestamps, version). Admin responses include what the dashboard needs.
 */
const plain = (item) => (typeof item?.toObject === 'function' ? item.toObject() : item);

export function toAdminService(item) {
  const { _id, __v, ...rest } = plain(item);
  return { id: String(_id), ...rest };
}

export function toPublicService(item) {
  const s = plain(item);
  const image = s.coverImage;
  return {
    id: String(s._id),
    slug: s.slug,
    title: s.title,
    shortDescription: s.shortDescription,
    description: s.description ?? '',
    category: s.category ?? '',
    features: s.features ?? [],
    featured: Boolean(s.featured),
    image: image?.secureUrl
      ? { url: image.secureUrl, alt: image.alt || s.title, width: image.width ?? null, height: image.height ?? null }
      : null,
  };
}

/** Fields needed for the public listing. */
export const PUBLIC_SERVICE_SELECT = 'slug title shortDescription description category features featured coverImage';
