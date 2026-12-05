/**
 * Shapes project data for API responses.
 * Public responses never include internal fields (status, publicId, version,
 * displayOrder). Admin responses include everything the dashboard needs.
 */
const plain = (project) => (typeof project?.toObject === 'function' ? project.toObject() : project);

export function toAdminProject(project) {
  const { _id, __v, ...rest } = plain(project);
  return { id: String(_id), ...rest };
}

const publicImage = (image) =>
  image ? { url: image.secureUrl, alt: image.alt ?? '', width: image.width ?? null, height: image.height ?? null } : null;

export function toPublicProjectSummary(project) {
  const p = plain(project);
  return {
    id: String(p._id),
    slug: p.slug,
    title: p.title,
    shortDescription: p.shortDescription,
    category: p.category,
    location: p.location ?? '',
    featured: Boolean(p.featured),
    coverImage: publicImage(p.coverImage),
    publishedAt: p.publishedAt ?? null,
  };
}

export function toPublicProjectDetail(project) {
  const p = plain(project);
  return {
    ...toPublicProjectSummary(p),
    description: p.description ?? '',
    images: (p.images ?? []).map(publicImage),
  };
}

/** Fields needed for public listings (detail-only fields excluded). */
export const PUBLIC_SUMMARY_SELECT = 'slug title shortDescription category location featured coverImage publishedAt';
