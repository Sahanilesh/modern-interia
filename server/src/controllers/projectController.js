import { Project } from '../models/Project.js';
import { buildProjectFilter, listProjects } from '../services/projectService.js';
import { AppError } from '../utils/AppError.js';
import { PUBLIC_SUMMARY_SELECT, toPublicProjectDetail, toPublicProjectSummary } from '../utils/projectSerializers.js';

/*
 * Public project endpoints. EVERY query here is pinned to status: 'published',
 * so drafts can never be returned, whatever the query string says.
 */
const PUBLISHED = 'published';

/** GET /api/projects?page&limit&category&search&featured&sort */
export async function listPublishedProjects(req, res) {
  const { page, limit, sort, search, category, featured } = req.validated.query;
  const filter = { ...buildProjectFilter({ search, category, featured }), status: PUBLISHED };
  const { items, pagination } = await listProjects({ filter, sort, page, limit, select: PUBLIC_SUMMARY_SELECT });
  res.status(200).json({ success: true, data: { items: items.map(toPublicProjectSummary), pagination } });
}

/** GET /api/projects/featured?limit */
export async function listFeaturedProjects(req, res) {
  const { limit } = req.validated.query;
  const items = await Project.find({ status: PUBLISHED, featured: true })
    .sort({ displayOrder: 1, publishedAt: -1, _id: -1 })
    .limit(limit)
    .select(PUBLIC_SUMMARY_SELECT)
    .lean();
  res.status(200).json({ success: true, data: { items: items.map(toPublicProjectSummary) } });
}

/** GET /api/projects/:slug (published only; drafts look exactly like missing projects) */
export async function getPublishedProject(req, res) {
  const project = await Project.findOne({ slug: req.params.slug, status: PUBLISHED }).lean();
  if (!project) throw new AppError(404, 'Project not found.');
  res.status(200).json({ success: true, data: { project: toPublicProjectDetail(project) } });
}
