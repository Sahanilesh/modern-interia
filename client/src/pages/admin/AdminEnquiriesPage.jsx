import { Eye, Inbox, MessageCircle, Phone, RotateCcw, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import EnquiryStatusBadge from '../../components/admin/enquiries/EnquiryStatusBadge.jsx';
import Pagination from '../../components/admin/Pagination.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import {
  ENQUIRY_SERVICE_OPTIONS,
  ENQUIRY_STATUS_OPTIONS,
  formatPhone,
  getEnquiryServiceLabel,
} from '../../config/enquiry.js';
import { useAdminListParams } from '../../hooks/useAdminListParams.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { fetchAdminEnquiries } from '../../services/adminEnquiryService.js';
import { getErrorMessage } from '../../services/api.js';
import { customerTelHref, customerWhatsappHref } from '../../utils/contactLinks.js';
import { formatDateTime } from '../../utils/dates.js';

const PAGE_SIZE = 20;
const STATUS_VALUES = ENQUIRY_STATUS_OPTIONS.map((s) => s.value);
const LIST_OPTIONS = { categoryKey: 'service', statusValues: STATUS_VALUES, dateKeys: ['from', 'to'] };

const actionButton =
  'flex h-10 w-10 items-center justify-center border border-transparent text-stone transition-colors hover:border-sand hover:bg-white hover:text-ink';

/** /admin/enquiries: search, filter and open website enquiries. */
export default function AdminEnquiriesPage() {
  usePageMeta({ title: 'Enquiries | Admin', noIndex: true });
  const location = useLocation();
  const navigate = useNavigate();
  const [params, updateParams] = useAdminListParams(ENQUIRY_SERVICE_OPTIONS, LIST_OPTIONS);
  const [searchInput, setSearchInput] = useState(params.search);
  const [state, setState] = useState({ status: 'loading', items: [], pagination: null, error: '' });
  const [notice, setNotice] = useState(location.state?.flash ?? null);
  const requestRef = useRef(0);

  // Show a message passed from the detail page once, then clear it from history.
  useEffect(() => {
    if (location.state?.flash) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location, navigate]);

  // Debounce typing in the search box.
  useEffect(() => {
    if (searchInput.trim() === params.search) return undefined;
    const timer = setTimeout(() => updateParams({ search: searchInput.trim() }), 350);
    return () => clearTimeout(timer);
  }, [searchInput, params.search, updateParams]);

  const invalidRange = Boolean(params.from && params.to && params.from > params.to);

  const load = useCallback(async () => {
    requestRef.current += 1;
    const requestId = requestRef.current;
    if (invalidRange) {
      setState({ status: 'ready', items: [], pagination: null, error: '' });
      return;
    }
    setState((previous) => ({ ...previous, status: 'loading', error: '' }));
    try {
      const data = await fetchAdminEnquiries({
        page: params.page,
        limit: PAGE_SIZE,
        search: params.search,
        status: params.status || undefined,
        service: params.service || undefined,
        from: params.from || undefined,
        to: params.to || undefined,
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
  }, [params.page, params.search, params.status, params.service, params.from, params.to, invalidRange, updateParams]);

  useEffect(() => {
    load();
  }, [load]);

  const filtersActive = Boolean(params.search || params.status || params.service || params.from || params.to);
  const { items, pagination } = state;
  const loading = state.status === 'loading';

  return (
    <>
      <AdminPageHeader
        eyebrow="Customers"
        title="Enquiries"
        description="Enquiries sent through the website contact form. Open one to update its status, add notes or follow up."
      >
        <button type="button" onClick={load} disabled={loading} className="btn-outline min-h-11 px-5">
          <RotateCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          {loading ? 'Refreshing' : 'Refresh'}
        </button>
      </AdminPageHeader>

      {notice && (
        <AdminNotice type={notice.type} onDismiss={() => setNotice(null)} className="mt-8">
          {notice.message}
        </AdminNotice>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="relative sm:col-span-2 lg:col-span-2">
          <span className="sr-only">Search enquiries</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name, phone or email"
            maxLength={100}
            className="input-field pl-11"
          />
        </label>
        <label>
          <span className="sr-only">Filter by status</span>
          <select value={params.status} onChange={(event) => updateParams({ status: event.target.value })} className="input-field">
            <option value="">All statuses</option>
            {ENQUIRY_STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by service</span>
          <select value={params.service} onChange={(event) => updateParams({ service: event.target.value })} className="input-field">
            <option value="">All services</option>
            {ENQUIRY_SERVICE_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[0.65rem] tracking-[0.16em] text-stone uppercase">Received from</span>
          <input
            type="date"
            value={params.from}
            max={params.to || undefined}
            onChange={(event) => updateParams({ from: event.target.value })}
            className="input-field"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[0.65rem] tracking-[0.16em] text-stone uppercase">Received to</span>
          <input
            type="date"
            value={params.to}
            min={params.from || undefined}
            onChange={(event) => updateParams({ to: event.target.value })}
            className="input-field"
          />
        </label>
      </div>
      {filtersActive && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              updateParams({ search: '', status: '', service: '', from: '', to: '' });
            }}
            className="min-h-11 px-3 text-xs tracking-[0.16em] text-stone uppercase underline-offset-4 hover:text-ink hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
      {invalidRange && (
        <AdminNotice type="warning" className="mt-4">
          The “from” date is after the “to” date. Change one of them to see enquiries.
        </AdminNotice>
      )}

      <section aria-label="Enquiry list" aria-busy={loading} className="mt-6">
        {loading && items.length === 0 && <Loader className="border border-sand bg-white py-16" label="Loading enquiries" />}

        {state.status === 'error' && (
          <ErrorFallback title="Enquiries could not be loaded" message={state.error} onRetry={load} className="border border-sand bg-white py-12" />
        )}

        {state.status === 'ready' && items.length === 0 && !invalidRange && (
          <div className="flex flex-col items-center border border-dashed border-taupe bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/10 text-bronze">
              <Inbox className="h-6 w-6" aria-hidden="true" />
            </span>
            {filtersActive ? (
              <>
                <h2 className="mt-5 font-display text-3xl">No enquiries match these filters</h2>
                <p className="mt-3 text-sm text-stone">Try a different search or clear the filters.</p>
              </>
            ) : (
              <>
                <h2 className="mt-5 font-display text-3xl">No enquiries yet</h2>
                <p className="mt-3 max-w-md text-sm text-stone">
                  When a visitor sends the contact form on the website, their enquiry appears here.
                </p>
              </>
            )}
          </div>
        )}

        {items.length > 0 && state.status !== 'error' && (
          <>
            <p className="mb-3 text-sm text-stone" aria-live="polite">
              {pagination.total} enquir{pagination.total === 1 ? 'y' : 'ies'}
              {loading && ' · updating…'}
            </p>
            <div className="hidden border-x border-t border-sand bg-paper px-4 py-3 text-[0.65rem] tracking-[0.2em] text-stone uppercase xl:grid xl:grid-cols-[minmax(0,1.4fr)_150px_minmax(0,1fr)_minmax(0,1fr)_120px_140px_auto] xl:gap-4">
              <span>Customer</span>
              <span>Phone</span>
              <span>Service</span>
              <span>Location</span>
              <span>Status</span>
              <span>Received</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className={`divide-y divide-sand border border-sand bg-white transition-opacity ${loading ? 'opacity-60' : ''}`}>
              {items.map((item) => {
                const whatsapp = customerWhatsappHref(item.phone);
                return (
                  <li
                    key={item.id}
                    className="grid gap-x-4 gap-y-2 p-4 xl:grid-cols-[minmax(0,1.4fr)_150px_minmax(0,1fr)_minmax(0,1fr)_120px_140px_auto] xl:items-center"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/admin/enquiries/${item.id}`}
                        className={`block truncate text-ink underline-offset-4 hover:underline ${item.status === 'new' ? 'font-semibold' : 'font-medium'}`}
                      >
                        {item.customerName}
                      </Link>
                      <p className="mt-1 truncate text-xs text-stone">{item.email || 'No email given'}</p>
                    </div>
                    <span className="text-sm whitespace-nowrap text-ink">{formatPhone(item.phone)}</span>
                    <span className="text-sm text-ink">{getEnquiryServiceLabel(item.service)}</span>
                    <span className="truncate text-sm text-stone">{item.location}</span>
                    <span>
                      <EnquiryStatusBadge status={item.status} />
                    </span>
                    <span className="text-sm text-stone">{formatDateTime(item.createdAt)}</span>
                    <div className="flex items-center justify-end gap-1 border-t border-sand pt-3 xl:border-0 xl:pt-0">
                      <Link to={`/admin/enquiries/${item.id}`} className={actionButton} title="View enquiry">
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">View enquiry from {item.customerName}</span>
                      </Link>
                      <a href={customerTelHref(item.phone)} className={actionButton} title="Call">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">Call {item.customerName}</span>
                      </a>
                      {whatsapp && (
                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={actionButton} title="Open WhatsApp chat">
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span className="sr-only">Open WhatsApp chat with {item.customerName} (opens in a new tab)</span>
                        </a>
                      )}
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
    </>
  );
}
