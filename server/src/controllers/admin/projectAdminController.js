import { Project } from '../../models/Project.js';
import {
  buildProjectFilter,
  createProject,
  deleteProject,
  listProjects,
  setProjectFeatured,
  setProjectStatus,
  updateProject,
} from '../../services/projectService.js';
import { AppError } from '../../utils/AppError.js';
import { toAdminProject } from '../../utils/projectSerializers.js';

/** Adds a warning when image cleanup partly failed after a successful DB change. */
function cleanupWarnings(cleanup) {
  if (!cleanup?.failed?.length) return undefined;
  return [
    `${cleanup.failed.length} old image(s) could not be removed from image storage. ` +
      'The project itself was saved correctly; the unused files can be removed later.',
  ];
}

/** GET /api/admin/projects */
export async function listAdminProjects(req, res) {
  const { page, limit, sort, search, category, status, featured } = req.validated.query;
  const filter = buildProjectFilter({ search, category, status, featured });
  const { items, pagination } = await listProjects({ filter, sort, page, limit, select: '-description' });
  res.status(200).json({ success: true, data: { items: items.map(toAdminProject), pagination } });
}

/** GET /api/admin/projects/:id */
export async function getAdminProject(req, res) {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError(404, 'Project not found.');
  res.status(200).json({ success: true, data: { project: toAdminProject(project) } });
}

/** POST /api/admin/projects (multipart or JSON) */
export async function createAdminProject(req, res) {
  const project = await createProject(req.body, req.files);
  res.status(201).json({ success: true, message: 'Project created.', data: { project: toAdminProject(project) } });
}

/** PATCH /api/admin/projects/:id (multipart or JSON) */
export async function updateAdminProject(req, res) {
  const { project, cleanup } = await updateProject(req.params.id, req.body, req.files);
  res.status(200).json({
    success: true,
    message: 'Project saved.',
    data: { project: toAdminProject(project) },
    warnings: cleanupWarnings(cleanup),
  });
}

/** PATCH /api/admin/projects/:id/status */
export async function updateAdminProjectStatus(req, res) {
  const project = await setProjectStatus(req.params.id, req.body.status);
  res.status(200).json({
    success: true,
    message: project.status === 'published' ? 'Project published.' : 'Project moved to drafts.',
    data: { project: toAdminProject(project) },
  });
}

/** PATCH /api/admin/projects/:id/featured */
export async function updateAdminProjectFeatured(req, res) {
  const project = await setProjectFeatured(req.params.id, req.body.featured);
  res.status(200).json({
    success: true,
    message: project.featured ? 'Project marked as featured.' : 'Project removed from featured.',
    data: { project: toAdminProject(project) },
  });
}

/** DELETE /api/admin/projects/:id */
export async function deleteAdminProject(req, res) {
  const { cleanup } = await deleteProject(req.params.id);
  res.status(200).json({ success: true, message: 'Project deleted.', warnings: cleanupWarnings(cleanup) });
}
