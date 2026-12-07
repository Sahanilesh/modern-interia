import { Eye, EyeOff, MessageSquareQuote, Pencil, Plus, RotateCcw, Search, Star, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination from '../../components/admin/Pagination.jsx';
import StatusBadge from '../../components/admin/StatusBadge.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import StarRating from '../../components/common/StarRating.jsx';
import { testimonialMeta } from '../../components/testimonials/TestimonialCard.jsx';
import { TESTIMONIAL_RATING_OPTIONS } from '../../config/testimonials.js';
import { useAdminListParams } from '../../hooks/useAdminListParams.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import {
  deleteAdminTestimonial,
  fetchAdminTestimonials,
  setAdminTestimonialFeatured,
  setAdminTestimonialStatus,
} from '../../services/adminTestimonialService.js';
import { getErrorMessage } from '../../services/api.js';

const PAGE_SIZE = 12;
const NO_CATEGORIES = [];
const CHOICE_KEYS = { rating: TESTIMONIAL_RATING_OPTIONS.map((o) => o.value), featured: ['true', 'false'] };
const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });
const excerpt = (text, max = 140) => (text.length > max ? `${text.slice(0, max).trimEnd()}…` : text);

const actionButton =
  'flex h-10 w-10 items-center justify-center border border-transparent text-stone transition-colors hover:border-sand hover:bg-white hover:text-ink disabled:cursor-not-allowed disabled:opacity-40';

/** /admin/testimonials: list, search, filter, publish, feature and delete testimonials. */
export default function AdminTestimonialsPage() {
  usePageMeta({ title: 'Testimonials | Admin', noIndex: true });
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
      const data = await fetchAdminTestimonials({
        page: params.page,
        limit: PAGE_SIZE,
        search: params.search || undefined,
        status: params.status || undefined,
        rating: params.rating || undefined,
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
  }, [params.page, params.search, params.status, params.rating, params.featured, updateParams]);

  useEffect(() => {
    load();
  }, [load]);

  const runRowAction = async (testimonial, action) => {
    setBusyId(testimonial.id);
    try {
      const result = await action();
      const updated = result.data.testimonial;
      setState((previous) => ({ ...previous, items: previous.items.map((t) => (t.id === updated.id ? updated : t)) }));
      setNotice({ type: 'success', message: result.message });
    } catch (error) {
      const message = getErrorMessage(error);
      setNotice({
        type: 'error',
        message: error?.response?.data?.details?.permissionConfirmed
          ? `${message} Open “${testimonial.customerName}” with Edit to confirm it.`
          : message,
      });
    } finally {
      setBusyId(null);
    }
  };

  const togglePublished = (t) =>
    runRowAction(t, () => setAdminTestimonialStatus(t.id, t.status === 'published' ? 'draft' : 'published'));
  const toggleFeatured = (t) => runRowAction(t, () => setAdminTestimonialFeatured(t.id, !t.featured));

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteAdminTestimonial(toDelete.id);
      setNotice({ type: 'success', message: `The testimonial from “${toDelete.customerName}” was deleted.` });
      const deletedId = toDelete.id;
      setState((previous) => ({ ...previous, items: previous.items.filter((t) => t.id !== deletedId) }));
      setToDelete(null);
      load();
    } catch (error) {
      setNotice({ type: 'error', message: getErrorMessage(error) });
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = Boolean(params.search || params.status || params.rating || params.featured);
  const { items, pagination } = state;
  const loading = state.status === 'loading';

  return (
    <>
      <AdminPageHeader
        eyebrow="Content"
        title="Testimonials"
        description="Add genuine client reviews and choose which ones appear on the website’s homepage."
      >
        <button type="button" onClick={load} disabled={loading} className="btn-outline min-h-11 px-4" title="Refresh list">
          <RotateCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Refresh</span>
        </button>
        <Link to="/admin/testimonials/new" className="btn-primary min-h-11 px-5">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add testimonial
        </Link>
      </AdminPageHeader>

      {notice && (
        <AdminNotice type={notice.type} onDismiss={() => setNotice(null)} className="mt-8">
          {notice.message}
        </AdminNotice>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_170px_150px_170px_auto]">
        <label className="relative sm:col-span-3 lg:col-span-1">
          <span className="sr-only">Search testimonials (name, review, location or project type)</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name, review or location"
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
          <span className="sr-only">Filter by rating</span>
          <select value={params.rating} onChange={(event) => updateParams({ rating: event.target.value })} className="input-field">
            <option value="">All ratings</option>
            {TESTIMONIAL_RATING_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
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
              updateParams({ search: '', status: '', rating: '', featured: '' });
            }}
            className="min-h-11 px-3 text-xs tracking-[0.16em] text-stone uppercase underline-offset-4 hover:text-ink hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      <section aria-label="Testimonials list" aria-busy={loading} className="mt-6">
        {loading && items.length === 0 && <Loader className="border border-sand bg-white py-16" label="Loading testimonials" />}

        {state.status === 'error' && (
          <ErrorFallback title="Testimonials could not be loaded" message={state.error} onRetry={load} className="border border-sand bg-white py-12" />
        )}

        {state.status === 'ready' && pagination && items.length === 0 && (
          <div className="flex flex-col items-center border border-dashed border-taupe bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/10 text-bronze">
              <MessageSquareQuote className="h-6 w-6" aria-hidden="true" />
            </span>
            {filtersActive ? (
              <>
                <h2 className="mt-5 font-display text-3xl">No testimonials match these filters</h2>
                <p className="mt-3 text-sm text-stone">Try a different search or clear the filters.</p>
              </>
            ) : (
              <>
                <h2 className="mt-5 font-display text-3xl">No testimonials yet</h2>
                <p className="mt-3 max-w-md text-sm text-stone">
                  Add a review a client has given you. It stays a draft until you confirm the client agreed to share it and publish it.
                  Until then, the homepage shows no testimonials section.
                </p>
                <Link to="/admin/testimonials/new" className="btn-primary mt-8">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add testimonial
                </Link>
              </>
            )}
          </div>
        )}

        {items.length > 0 && state.status !== 'error' && (
          <>
            <p className="mb-3 text-sm text-stone" aria-live="polite">
              {pagination.total} testimonial{pagination.total === 1 ? '' : 's'}
              {loading && ' · updating…'}
            </p>
            <div className="hidden border-x border-t border-sand bg-paper px-4 py-3 text-[0.65rem] tracking-[0.2em] text-stone uppercase lg:grid lg:grid-cols-[minmax(0,1fr)_100px_110px_100px_auto] lg:gap-4">
              <span>Client and review</span>
              <span>Rating</span>
              <span>Status</span>
              <span>Updated</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className={`divide-y divide-sand border border-sand bg-white transition-opacity ${loading ? 'opacity-60' : ''}`}>
              {items.map((t) => {
                const busy = busyId === t.id;
                const published = t.status === 'published';
                const meta = [t.designation, testimonialMeta(t)].filter(Boolean).join(' · ');
                return (
                  <li key={t.id} className="grid grid-cols-1 items-center gap-x-4 gap-y-3 p-4 lg:grid-cols-[minmax(0,1fr)_100px_110px_100px_auto]">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2">
                        <Link to={`/admin/testimonials/${t.id}/edit`} className="truncate font-medium text-ink hover:underline">
                          {t.customerName}
                        </Link>
                        {t.featured && <Star className="h-4 w-4 shrink-0 fill-gold text-gold" aria-label="Featured" role="img" />}
                      </p>
                      {meta && <p className="mt-0.5 truncate text-xs text-stone">{meta}</p>}
                      <p className="mt-2 text-sm leading-relaxed text-ink/80">“{excerpt(t.review)}”</p>
                      {!t.permissionConfirmed && (
                        <p className="mt-2 text-xs text-amber-800">Permission not confirmed yet: it cannot be published.</p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-3 lg:hidden">
                        <StatusBadge status={t.status} />
                        <StarRating rating={t.rating} size="h-3.5 w-3.5" />
                        <span className="text-xs text-stone">{formatDate(t.updatedAt)}</span>
                      </div>
                    </div>
                    <span className="hidden lg:block">
                      <StarRating rating={t.rating} size="h-3.5 w-3.5" />
                    </span>
                    <span className="hidden lg:block">
                      <StatusBadge status={t.status} />
                    </span>
                    <span className="hidden text-sm text-stone lg:block">{formatDate(t.updatedAt)}</span>
                    <div className="flex items-center justify-end gap-1 border-t border-sand pt-3 lg:border-0 lg:pt-0">
                      <button
                        type="button"
                        onClick={() => togglePublished(t)}
                        disabled={busy}
                        className={actionButton}
                        title={published ? 'Unpublish (move to drafts)' : 'Publish'}
                      >
                        {published ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                        <span className="sr-only">
                          {published ? 'Unpublish' : 'Publish'} testimonial from {t.customerName}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFeatured(t)}
                        disabled={busy}
                        aria-pressed={t.featured}
                        className={actionButton}
                        title={t.featured ? 'Remove from featured' : 'Mark as featured'}
                      >
                        <Star className={`h-4 w-4 ${t.featured ? 'fill-gold text-gold' : ''}`} aria-hidden="true" />
                        <span className="sr-only">Featured: testimonial from {t.customerName}</span>
                      </button>
                      <Link to={`/admin/testimonials/${t.id}/edit`} className={actionButton} title="View and edit">
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">View and edit testimonial from {t.customerName}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setToDelete(t)}
                        disabled={busy}
                        className={`${actionButton} hover:text-red-700`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">Delete testimonial from {t.customerName}</span>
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
        title={`Delete the testimonial from “${toDelete?.customerName ?? ''}”?`}
        confirmLabel="Delete testimonial"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        This permanently removes the testimonial. This cannot be undone.
        {toDelete?.status === 'published' && ' It will disappear from the website immediately.'}
      </ConfirmDialog>
    </>
  );
}
