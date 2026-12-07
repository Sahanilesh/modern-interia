import { Eye, EyeOff, Pencil, Plus, RotateCcw, Search, Star, Trash2, Wrench } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination from '../../components/admin/Pagination.jsx';
import StatusBadge from '../../components/admin/StatusBadge.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import ResponsiveImage from '../../components/common/ResponsiveImage.jsx';
import { DEFAULT_SERVICE_IMAGES } from '../../data/serviceImages.js';
import { useAdminListParams } from '../../hooks/useAdminListParams.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import {
  deleteAdminService,
  fetchAdminServices,
  setAdminServiceFeatured,
  setAdminServiceStatus,
} from '../../services/adminServiceService.js';
import { getErrorMessage } from '../../services/api.js';
import { cloudinaryImage } from '../../utils/images.js';

const PAGE_SIZE = 12;
const NO_CATEGORIES = [];
const CHOICE_KEYS = { featured: ['true', 'false'] };
const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });

const actionButton =
  'flex h-10 w-10 items-center justify-center border border-transparent text-stone transition-colors hover:border-sand hover:bg-white hover:text-ink disabled:cursor-not-allowed disabled:opacity-40';

function Thumbnail({ service }) {
  if (service.coverImage?.secureUrl) {
    return (
      <ResponsiveImage
        image={cloudinaryImage(service.coverImage, service.title)}
        ratio={4 / 3}
        widths={[160, 320]}
        sizes="96px"
        className="w-24 shrink-0"
      />
    );
  }
  // No uploaded photo: show the default photo the website uses for the initial services, labelled as such.
  const fallback = DEFAULT_SERVICE_IMAGES[service.slug];
  if (fallback) {
    return (
      <div className="relative w-24 shrink-0" title="Default photo. Upload your own photo to replace it.">
        <ResponsiveImage image={fallback} ratio={4 / 3} widths={[160, 320]} sizes="96px" />
        <span className="absolute inset-x-0 bottom-0 bg-ink/75 py-0.5 text-center text-[0.55rem] tracking-[0.16em] text-ivory uppercase">
          Default
        </span>
      </div>
    );
  }
  return (
    <div className="flex aspect-[4/3] w-24 shrink-0 items-center justify-center bg-gradient-to-br from-sand to-taupe/50 px-2 text-center">
      <span className="text-[0.6rem] tracking-[0.16em] text-stone uppercase">No photo</span>
    </div>
  );
}

/** /admin/services: list, search, filter, publish, feature and delete services. */
export default function AdminServicesPage() {
  usePageMeta({ title: 'Services | Admin', noIndex: true });
  const location = useLocation();
  const navigate = useNavigate();
  const [params, updateParams] = useAdminListParams(NO_CATEGORIES, { choiceKeys: CHOICE_KEYS });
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

  // Keep the search box in step with the URL (e.g. "Clear filters", back button).
  useEffect(() => {
    setSearchInput((current) => (current.trim() === params.search ? current : params.search));
  }, [params.search]);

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
      const data = await fetchAdminServices({
        page: params.page,
        limit: PAGE_SIZE,
        search: params.search || undefined,
        status: params.status || undefined,
        featured: params.featured || undefined,
      });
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
  }, [params.page, params.search, params.status, params.featured, updateParams]);

  useEffect(() => {
    load();
  }, [load]);

  const runRowAction = async (service, action) => {
    setBusyId(service.id);
    try {
      const result = await action();
      const updated = result.data.service;
      setState((previous) => ({ ...previous, items: previous.items.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)) }));
      setNotice({ type: 'success', message: result.message });
    } catch (error) {
      setNotice({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const togglePublished = (s) => runRowAction(s, () => setAdminServiceStatus(s.id, s.status === 'published' ? 'draft' : 'published'));
  const toggleFeatured = (s) => runRowAction(s, () => setAdminServiceFeatured(s.id, !s.featured));

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const result = await deleteAdminService(toDelete.id);
      const message = `“${toDelete.title}” was deleted.`;
      setNotice(result.warnings?.length ? { type: 'warning', message: `${message} ${result.warnings.join(' ')}` } : { type: 'success', message });
      const deletedId = toDelete.id;
      setState((previous) => ({ ...previous, items: previous.items.filter((s) => s.id !== deletedId) }));
      setToDelete(null);
      load();
    } catch (error) {
      setNotice({ type: 'error', message: getErrorMessage(error) });
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = Boolean(params.search || params.status || params.featured);
  const { items, pagination } = state;
  const loading = state.status === 'loading';

  return (
    <>
      <AdminPageHeader
        eyebrow="Content"
        title="Services"
        description="Manage the services shown on the website’s Services page, homepage and footer."
      >
        <button type="button" onClick={load} disabled={loading} className="btn-outline min-h-11 px-4" title="Refresh list">
          <RotateCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Refresh</span>
        </button>
        <Link to="/admin/services/new" className="btn-primary min-h-11 px-5">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add service
        </Link>
      </AdminPageHeader>

      {notice && (
        <AdminNotice type={notice.type} onDismiss={() => setNotice(null)} className="mt-8">
          {notice.message}
        </AdminNotice>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto]">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search services (title or description)</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title or description"
            maxLength={100}
            className="input-field pl-11"
          />
        </label>
        <label>
          <span className="sr-only">Filter by status</span>
          <select value={params.status} onChange={(event) => updateParams({ status: event.target.value })} className="input-field">
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by featured</span>
          <select value={params.featured} onChange={(event) => updateParams({ featured: event.target.value })} className="input-field">
            <option value="">Featured and not</option>
            <option value="true">Featured only</option>
            <option value="false">Not featured</option>
          </select>
        </label>
        {filtersActive && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              updateParams({ search: '', status: '', featured: '' });
            }}
            className="min-h-11 px-3 text-xs tracking-[0.16em] text-stone uppercase underline-offset-4 hover:text-ink hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      <section aria-label="Services list" aria-busy={loading} className="mt-6">
        {loading && items.length === 0 && <Loader className="border border-sand bg-white py-16" label="Loading services" />}

        {state.status === 'error' && (
          <ErrorFallback title="Services could not be loaded" message={state.error} onRetry={load} className="border border-sand bg-white py-12" />
        )}

        {state.status === 'ready' && pagination && items.length === 0 && (
          <div className="flex flex-col items-center border border-dashed border-taupe bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/10 text-bronze">
              <Wrench className="h-6 w-6" aria-hidden="true" />
            </span>
            {filtersActive ? (
              <>
                <h2 className="mt-5 font-display text-3xl">No services match these filters</h2>
                <p className="mt-3 text-sm text-stone">Try a different search or clear the filters.</p>
              </>
            ) : (
              <>
                <h2 className="mt-5 font-display text-3xl">No services yet</h2>
                <p className="mt-3 max-w-md text-sm text-stone">
                  Add your first service, or create the nine original services on the server with{' '}
                  <code className="bg-paper px-1">npm run seed-services</code> (see the README). Until a service is published, the website’s
                  Services page shows a short “being updated” message.
                </p>
                <Link to="/admin/services/new" className="btn-primary mt-8">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add service
                </Link>
              </>
            )}
          </div>
        )}

        {items.length > 0 && state.status !== 'error' && (
          <>
            <p className="mb-3 text-sm text-stone" aria-live="polite">
              {pagination.total} service{pagination.total === 1 ? '' : 's'}
              {loading && ' · updating…'}
            </p>
            <div className="hidden border-x border-t border-sand bg-paper px-4 py-3 text-[0.65rem] tracking-[0.2em] text-stone uppercase lg:grid lg:grid-cols-[96px_minmax(0,1fr)_70px_110px_100px_auto] lg:gap-4">
              <span>Image</span>
              <span>Service</span>
              <span>Order</span>
              <span>Status</span>
              <span>Updated</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className={`divide-y divide-sand border border-sand bg-white transition-opacity ${loading ? 'opacity-60' : ''}`}>
              {items.map((service) => {
                const busy = busyId === service.id;
                const published = service.status === 'published';
                return (
                  <li
                    key={service.id}
                    className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-4 lg:grid-cols-[96px_minmax(0,1fr)_70px_110px_100px_auto]"
                  >
                    <Thumbnail service={service} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2">
                        <Link to={`/admin/services/${service.id}/edit`} className="truncate font-medium text-ink hover:underline">
                          {service.title}
                        </Link>
                        {service.featured && <Star className="h-4 w-4 shrink-0 fill-gold text-gold" aria-label="Featured" role="img" />}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-stone">
                        /services#{service.slug}
                        {service.category && ` · ${service.category}`}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-ink/80">{service.shortDescription}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 lg:hidden">
                        <StatusBadge status={service.status} />
                        <span className="text-xs text-stone">
                          Order {service.displayOrder} · {formatDate(service.updatedAt)}
                        </span>
                      </div>
                    </div>
                    <span className="hidden text-sm text-ink lg:block">{service.displayOrder}</span>
                    <span className="hidden lg:block">
                      <StatusBadge status={service.status} />
                    </span>
                    <span className="hidden text-sm text-stone lg:block">{formatDate(service.updatedAt)}</span>
                    <div className="col-span-2 flex items-center justify-end gap-1 border-t border-sand pt-3 lg:col-span-1 lg:border-0 lg:pt-0">
                      <button
                        type="button"
                        onClick={() => togglePublished(service)}
                        disabled={busy}
                        className={actionButton}
                        title={published ? 'Unpublish (move to drafts)' : 'Publish'}
                      >
                        {published ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                        <span className="sr-only">
                          {published ? 'Unpublish' : 'Publish'} {service.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFeatured(service)}
                        disabled={busy}
                        aria-pressed={service.featured}
                        className={actionButton}
                        title={service.featured ? 'Remove from featured' : 'Mark as featured'}
                      >
                        <Star className={`h-4 w-4 ${service.featured ? 'fill-gold text-gold' : ''}`} aria-hidden="true" />
                        <span className="sr-only">Featured: {service.title}</span>
                      </button>
                      <Link to={`/admin/services/${service.id}/edit`} className={actionButton} title="Edit">
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">Edit {service.title}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setToDelete(service)}
                        disabled={busy}
                        className={`${actionButton} hover:text-red-700`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">Delete {service.title}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6">
              <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={(page) => updateParams({ page })} disabled={loading} />
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`Delete “${toDelete?.title ?? ''}”?`}
        confirmLabel="Delete service"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        This permanently removes the service{toDelete?.coverImage ? ' and its photo from image storage' : ''}. This cannot be undone.
        {toDelete?.status === 'published' && ' It will disappear from the website immediately, and links to it will no longer find it.'}
      </ConfirmDialog>
    </>
  );
}
