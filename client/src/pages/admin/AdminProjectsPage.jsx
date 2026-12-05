import { Eye, EyeOff, FolderKanban, ImageOff, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination from '../../components/admin/Pagination.jsx';
import StatusBadge from '../../components/admin/StatusBadge.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import ResponsiveImage from '../../components/common/ResponsiveImage.jsx';
import { getProjectCategoryLabel, PROJECT_CATEGORY_OPTIONS } from '../../config/projectCategories.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import {
  deleteAdminProject,
  fetchAdminProjects,
  setAdminProjectFeatured,
  setAdminProjectStatus,
} from '../../services/adminProjectService.js';
import { getErrorMessage } from '../../services/api.js';
import { cloudinaryImage } from '../../utils/images.js';

const PAGE_SIZE = 12;
const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });

function useListParams() {
  const [params, setParams] = useSearchParams();
  const values = {
    page: Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1),
    search: params.get('search') ?? '',
    category: PROJECT_CATEGORY_OPTIONS.some((c) => c.value === params.get('category')) ? params.get('category') : '',
    status: ['draft', 'published'].includes(params.get('status')) ? params.get('status') : '',
  };
  const update = useCallback(
    (changes) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, String(value)) : next.delete(key)));
          if (!('page' in changes)) next.delete('page'); // new filters start at page 1
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  return [values, update];
}

function Thumbnail({ project }) {
  return project.coverImage ? (
    <ResponsiveImage
      image={cloudinaryImage(project.coverImage, project.title)}
      ratio={4 / 3}
      widths={[160, 320]}
      sizes="96px"
      className="w-24 shrink-0"
    />
  ) : (
    <div className="flex aspect-[4/3] w-24 shrink-0 items-center justify-center bg-sand/60 text-taupe" title="No cover image">
      <ImageOff className="h-5 w-5" aria-hidden="true" />
      <span className="sr-only">No cover image</span>
    </div>
  );
}

const actionButton =
  'flex h-10 w-10 items-center justify-center border border-transparent text-stone transition-colors hover:border-sand hover:bg-white hover:text-ink disabled:cursor-not-allowed disabled:opacity-40';

export default function AdminProjectsPage() {
  usePageMeta({ title: 'Projects | Admin', noIndex: true });
  const location = useLocation();
  const navigate = useNavigate();
  const [params, updateParams] = useListParams();
  const [searchInput, setSearchInput] = useState(params.search);
  const [state, setState] = useState({ status: 'loading', items: [], pagination: null, error: '' });
  const [notice, setNotice] = useState(location.state?.flash ?? null);
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const requestRef = useRef(0);

  // Show a message passed from the form page once, then clear it from history.
  useEffect(() => {
    if (location.state?.flash) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location, navigate]);

  // Debounce typing in the search box.
  useEffect(() => {
    if (searchInput.trim() === params.search) return undefined;
    const timer = setTimeout(() => updateParams({ search: searchInput.trim() }), 350);
    return () => clearTimeout(timer);
  }, [searchInput, params.search, updateParams]);

  const load = useCallback(async () => {
    requestRef.current += 1;
    const requestId = requestRef.current;
    setState((previous) => ({ ...previous, status: 'loading', error: '' }));
    try {
      const data = await fetchAdminProjects({ ...params, limit: PAGE_SIZE, category: params.category || undefined, status: params.status || undefined });
      if (requestId !== requestRef.current) return;
      // A deleted last item can leave us past the final page: step back.
      if (data.items.length === 0 && params.page > 1 && params.page > data.pagination.totalPages) {
        updateParams({ page: data.pagination.totalPages });
        return;
      }
      setState({ status: 'ready', items: data.items, pagination: data.pagination, error: '' });
    } catch (error) {
      if (requestId === requestRef.current) setState((previous) => ({ ...previous, status: 'error', error: getErrorMessage(error) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.page, params.search, params.category, params.status, updateParams]);

  useEffect(() => {
    load();
  }, [load]);

  const replaceItem = (project) =>
    setState((previous) => ({ ...previous, items: previous.items.map((item) => (item.id === project.id ? { ...item, ...project } : item)) }));

  const runRowAction = async (project, action) => {
    setBusyId(project.id);
    try {
      const result = await action();
      replaceItem(result.data.project);
      setNotice({ type: 'success', message: result.message });
    } catch (error) {
      setNotice({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const togglePublished = (project) =>
    runRowAction(project, () => setAdminProjectStatus(project.id, project.status === 'published' ? 'draft' : 'published'));
  const toggleFeatured = (project) => runRowAction(project, () => setAdminProjectFeatured(project.id, !project.featured));

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const result = await deleteAdminProject(toDelete.id);
      setNotice(
        result.warnings?.length
          ? { type: 'warning', message: `“${toDelete.title}” was deleted. ${result.warnings.join(' ')}` }
          : { type: 'success', message: `“${toDelete.title}” was deleted.` },
      );
      const deletedId = toDelete.id;
      setState((previous) => ({ ...previous, items: previous.items.filter((item) => item.id !== deletedId) }));
      setToDelete(null);
      load();
    } catch (error) {
      setNotice({ type: 'error', message: getErrorMessage(error) });
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = Boolean(params.search || params.category || params.status);
  const { items, pagination } = state;
  const imageCount = toDelete ? (toDelete.coverImage ? 1 : 0) + (toDelete.images?.length ?? 0) : 0;

  return (
    <>
      <AdminPageHeader eyebrow="Content" title="Projects" description="Create, edit and publish the projects shown on your website.">
        <Link to="/admin/projects/new" className="btn-primary min-h-11 px-5">
          <Plus className="h-4 w-4" aria-hidden="true" /> New project
        </Link>
      </AdminPageHeader>

      {notice && (
        <AdminNotice type={notice.type} onDismiss={() => setNotice(null)} className="mt-8">
          {notice.message}
        </AdminNotice>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_180px_auto]">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search projects</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title, description or location"
            maxLength={100}
            className="input-field pl-11"
          />
        </label>
        <label>
          <span className="sr-only">Filter by category</span>
          <select value={params.category} onChange={(event) => updateParams({ category: event.target.value })} className="input-field">
            <option value="">All categories</option>
            {PROJECT_CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by status</span>
          <select value={params.status} onChange={(event) => updateParams({ status: event.target.value })} className="input-field">
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </label>
        {filtersActive && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              updateParams({ search: '', category: '', status: '' });
            }}
            className="min-h-11 px-3 text-xs tracking-[0.16em] text-stone uppercase underline-offset-4 hover:text-ink hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      <section aria-label="Project list" aria-busy={state.status === 'loading'} className="mt-6">
        {state.status === 'loading' && items.length === 0 && <Loader className="border border-sand bg-white py-16" label="Loading projects" />}

        {state.status === 'error' && (
          <ErrorFallback title="Projects could not be loaded" message={state.error} onRetry={load} className="border border-sand bg-white py-12" />
        )}

        {state.status !== 'error' && pagination && items.length === 0 && state.status === 'ready' && (
          <div className="flex flex-col items-center border border-dashed border-taupe bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/10 text-bronze">
              <FolderKanban className="h-6 w-6" aria-hidden="true" />
            </span>
            {filtersActive ? (
              <>
                <h2 className="mt-5 font-display text-3xl">No projects match these filters</h2>
                <p className="mt-3 text-sm text-stone">Try a different search or clear the filters.</p>
              </>
            ) : (
              <>
                <h2 className="mt-5 font-display text-3xl">No projects yet</h2>
                <p className="mt-3 max-w-md text-sm text-stone">
                  Add your first project. Until a project is published, the website keeps showing the labelled inspiration samples.
                </p>
                <Link to="/admin/projects/new" className="btn-primary mt-8">
                  <Plus className="h-4 w-4" aria-hidden="true" /> New project
                </Link>
              </>
            )}
          </div>
        )}

        {items.length > 0 && state.status !== 'error' && (
          <>
            <p className="mb-3 text-sm text-stone" aria-live="polite">
              {pagination.total} project{pagination.total === 1 ? '' : 's'}
              {state.status === 'loading' && ' · updating…'}
            </p>
            <div className="hidden border-x border-t border-sand bg-paper px-4 py-3 text-[0.65rem] tracking-[0.2em] text-stone uppercase lg:grid lg:grid-cols-[96px_minmax(0,1fr)_120px_110px_100px_auto] lg:gap-4">
              <span>Cover</span>
              <span>Project</span>
              <span>Category</span>
              <span>Status</span>
              <span>Updated</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className={`divide-y divide-sand border border-sand bg-white transition-opacity ${state.status === 'loading' ? 'opacity-60' : ''}`}>
              {items.map((project) => {
                const busy = busyId === project.id;
                const published = project.status === 'published';
                return (
                  <li
                    key={project.id}
                    className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-4 lg:grid-cols-[96px_minmax(0,1fr)_120px_110px_100px_auto]"
                  >
                    <Thumbnail project={project} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium text-ink">
                        <span className="truncate">{project.title}</span>
                        {project.featured && (
                          <Star className="h-4 w-4 shrink-0 fill-gold text-gold" aria-label="Featured" role="img" />
                        )}
                      </p>
                      <p className="mt-1 truncate text-xs text-stone">/projects/{project.slug}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 lg:hidden">
                        <StatusBadge status={project.status} />
                        <span className="text-xs text-stone">
                          {getProjectCategoryLabel(project.category)} · {formatDate(project.updatedAt)}
                        </span>
                      </div>
                    </div>
                    <span className="hidden text-sm text-ink lg:block">{getProjectCategoryLabel(project.category)}</span>
                    <span className="hidden lg:block">
                      <StatusBadge status={project.status} />
                    </span>
                    <span className="hidden text-sm text-stone lg:block">{formatDate(project.updatedAt)}</span>
                    <div className="col-span-2 flex items-center justify-end gap-1 border-t border-sand pt-3 lg:col-span-1 lg:border-0 lg:pt-0">
                      <button
                        type="button"
                        onClick={() => togglePublished(project)}
                        disabled={busy}
                        className={actionButton}
                        title={published ? 'Unpublish (move to drafts)' : 'Publish'}
                      >
                        {published ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                        <span className="sr-only">
                          {published ? 'Unpublish' : 'Publish'} {project.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFeatured(project)}
                        disabled={busy}
                        aria-pressed={project.featured}
                        className={actionButton}
                        title={project.featured ? 'Remove from featured' : 'Mark as featured'}
                      >
                        <Star className={`h-4 w-4 ${project.featured ? 'fill-gold text-gold' : ''}`} aria-hidden="true" />
                        <span className="sr-only">Featured: {project.title}</span>
                      </button>
                      <Link to={`/admin/projects/${project.id}/edit`} className={actionButton} title="Edit">
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">Edit {project.title}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setToDelete(project)}
                        disabled={busy}
                        className={`${actionButton} hover:text-red-700`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">Delete {project.title}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6">
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onChange={(page) => updateParams({ page })}
                disabled={state.status === 'loading'}
              />
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`Delete “${toDelete?.title ?? ''}”?`}
        confirmLabel="Delete project"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        This permanently removes the project
        {imageCount > 0 ? ` and its ${imageCount} image${imageCount === 1 ? '' : 's'} from image storage` : ''}. This cannot be undone.
        {toDelete?.status === 'published' && ' It will disappear from the website immediately.'}
      </ConfirmDialog>
    </>
  );
}
