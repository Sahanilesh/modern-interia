import { GalleryItem } from '../../models/GalleryItem.js';
import {
  buildGalleryFilter,
  createGalleryItem,
  deleteGalleryItem,
  listGalleryItems,
  setGalleryItemOrder,
  setGalleryItemStatus,
  updateGalleryItem,
} from '../../services/galleryService.js';
import { AppError } from '../../utils/AppError.js';
import { toAdminGalleryItem } from '../../utils/gallerySerializers.js';

/** Adds a warning when image cleanup failed after a successful DB change. */
function cleanupWarnings(cleanup) {
  if (!cleanup?.failed?.length) return undefined;
  return [
    'The old image could not be removed from image storage. ' +
      'The gallery item itself was saved correctly; the unused file can be removed later.',
  ];
}

/** GET /api/admin/gallery */
export async function listAdminGallery(req, res) {
  const { page, limit, sort, search, category, status } = req.validated.query;
  const filter = buildGalleryFilter({ search, category, status });
  const { items, pagination } = await listGalleryItems({ filter, sort, page, limit, select: '-description' });
  res.status(200).json({ success: true, data: { items: items.map(toAdminGalleryItem), pagination } });
}

/** GET /api/admin/gallery/:id */
export async function getAdminGalleryItem(req, res) {
  const item = await GalleryItem.findById(req.params.id);
  if (!item) throw new AppError(404, 'Gallery item not found.');
  res.status(200).json({ success: true, data: { item: toAdminGalleryItem(item) } });
}

/** POST /api/admin/gallery (multipart: data + image) */
export async function createAdminGalleryItem(req, res) {
  const item = await createGalleryItem(req.body, req.files);
  res.status(201).json({ success: true, message: 'Gallery item created.', data: { item: toAdminGalleryItem(item) } });
}

/** PATCH|PUT /api/admin/gallery/:id (multipart or JSON) */
export async function updateAdminGalleryItem(req, res) {
  const { item, cleanup } = await updateGalleryItem(req.params.id, req.body, req.files);
  res.status(200).json({
    success: true,
    message: 'Gallery item saved.',
    data: { item: toAdminGalleryItem(item) },
    warnings: cleanupWarnings(cleanup),
  });
}

/** PATCH /api/admin/gallery/:id/status */
export async function updateAdminGalleryStatus(req, res) {
  const item = await setGalleryItemStatus(req.params.id, req.body.status);
  res.status(200).json({
    success: true,
    message: item.status === 'published' ? 'Image published.' : 'Image moved to drafts.',
    data: { item: toAdminGalleryItem(item) },
  });
}

/** PATCH /api/admin/gallery/:id/order */
export async function updateAdminGalleryOrder(req, res) {
  const item = await setGalleryItemOrder(req.params.id, req.body.displayOrder);
  res.status(200).json({ success: true, message: 'Display order updated.', data: { item: toAdminGalleryItem(item) } });
}

/** DELETE /api/admin/gallery/:id */
export async function deleteAdminGalleryItem(req, res) {
  const { cleanup } = await deleteGalleryItem(req.params.id);
  res.status(200).json({ success: true, message: 'Gallery item deleted.', warnings: cleanupWarnings(cleanup) });
}
