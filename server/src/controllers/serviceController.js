import { listServices } from '../services/serviceService.js';
import { PUBLIC_SERVICE_SELECT, toPublicService } from '../utils/serviceSerializers.js';

/** Upper bound for the public list (the business offers about ten services). */
const MAX_PUBLIC_SERVICES = 100;

/*
 * Public services endpoint. The filter is pinned to status: 'published' and
 * built only from validated values, so drafts can never be returned.
 */

/** GET /api/services?featured -> all published services, by display order then title. */
export async function listPublishedServices(req, res) {
  const { featured } = req.validated.query;
  const filter = { status: 'published' };
  if (featured !== undefined) filter.featured = featured;
  const { items } = await listServices({ filter, limit: MAX_PUBLIC_SERVICES, select: PUBLIC_SERVICE_SELECT });
  res.status(200).json({ success: true, data: { items: items.map(toPublicService) } });
}
