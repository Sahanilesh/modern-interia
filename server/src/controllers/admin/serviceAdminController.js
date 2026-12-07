import { Service } from '../../models/Service.js';
import {
  buildServiceFilter,
  createService,
  deleteService,
  listServices,
  setServiceFeatured,
  setServiceOrder,
  setServiceStatus,
  updateService,
} from '../../services/serviceService.js';
import { AppError } from '../../utils/AppError.js';
import { toAdminService } from '../../utils/serviceSerializers.js';

/** Adds a warning when image cleanup failed after a successful DB change. */
function cleanupWarnings(cleanup) {
  if (!cleanup?.failed?.length) return undefined;
  return [
    'The old image could not be removed from image storage. ' +
      'The service itself was saved correctly; the unused file can be removed later.',
  ];
}

const respond = (res, status, message, service, warnings) =>
  res.status(status).json({ success: true, message, data: { service: toAdminService(service) }, warnings });

/** GET /api/admin/services */
export async function listAdminServices(req, res) {
  const { page, limit, sort, search, status, featured } = req.validated.query;
  const filter = buildServiceFilter({ search, status, featured });
  const { items, pagination } = await listServices({ filter, sort, page, limit, select: '-description' });
  res.status(200).json({ success: true, data: { items: items.map(toAdminService), pagination } });
}

/** GET /api/admin/services/:id */
export async function getAdminService(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError(404, 'Service not found.');
  res.status(200).json({ success: true, data: { service: toAdminService(service) } });
}

/** POST /api/admin/services (multipart: data + optional image, or JSON) */
export async function createAdminService(req, res) {
  respond(res, 201, 'Service created.', await createService(req.body, req.files));
}

/** PATCH /api/admin/services/:id (multipart or JSON) */
export async function updateAdminService(req, res) {
  const { service, cleanup } = await updateService(req.params.id, req.body, req.files);
  respond(res, 200, 'Service saved.', service, cleanupWarnings(cleanup));
}

/** PATCH /api/admin/services/:id/status */
export async function updateAdminServiceStatus(req, res) {
  const service = await setServiceStatus(req.params.id, req.body.status);
  respond(res, 200, service.status === 'published' ? 'Service published.' : 'Service moved to drafts.', service);
}

/** PATCH /api/admin/services/:id/featured */
export async function updateAdminServiceFeatured(req, res) {
  const service = await setServiceFeatured(req.params.id, req.body.featured);
  respond(res, 200, service.featured ? 'Service marked as featured.' : 'Service removed from featured.', service);
}

/** PATCH /api/admin/services/:id/order */
export async function updateAdminServiceOrder(req, res) {
  respond(res, 200, 'Display order updated.', await setServiceOrder(req.params.id, req.body.displayOrder));
}

/** DELETE /api/admin/services/:id */
export async function deleteAdminService(req, res) {
  const { cleanup } = await deleteService(req.params.id);
  res.status(200).json({ success: true, message: 'Service deleted.', warnings: cleanupWarnings(cleanup) });
}
