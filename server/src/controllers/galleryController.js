import { buildGalleryFilter, listGalleryItems } from '../services/galleryService.js';
import { PUBLIC_GALLERY_SELECT, toPublicGalleryItem } from '../utils/gallerySerializers.js';

/*
 * Public gallery endpoint. The query is pinned to status: 'published', so
 * drafts can never be returned, whatever the query string says.
 */

/** GET /api/gallery?page&limit&category&sort */
export async function listPublishedGallery(req, res) {
  const { page, limit, sort, category } = req.validated.query;
  const filter = { ...buildGalleryFilter({ category }), status: 'published' };
  const { items, pagination } = await listGalleryItems({ filter, sort, page, limit, select: PUBLIC_GALLERY_SELECT });
  res.status(200).json({ success: true, data: { items: items.map(toPublicGalleryItem), pagination } });
}
