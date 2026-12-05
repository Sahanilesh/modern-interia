/**
 * Shapes gallery data for API responses.
 * Public responses never include internal fields (status, publicId, version,
 * displayOrder, timestamps). Admin responses include what the dashboard needs.
 */
const plain = (item) => (typeof item?.toObject === 'function' ? item.toObject() : item);

export function toAdminGalleryItem(item) {
  const { _id, __v, ...rest } = plain(item);
  return { id: String(_id), ...rest };
}

export function toPublicGalleryItem(item) {
  const g = plain(item);
  return {
    id: String(g._id),
    title: g.title,
    description: g.description ?? '',
    category: g.category,
    location: g.location ?? '',
    image: g.image
      ? { url: g.image.secureUrl, alt: g.alt || g.title, width: g.image.width ?? null, height: g.image.height ?? null }
      : null,
  };
}

/** Fields needed for the public listing. */
export const PUBLIC_GALLERY_SELECT = 'title description category location image alt';
