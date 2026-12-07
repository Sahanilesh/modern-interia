import { ArrowLeft, Mail, MessageCircle, Phone, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import EnquiryStatusBadge from '../../components/admin/enquiries/EnquiryStatusBadge.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import {
  DELETABLE_ENQUIRY_STATUSES,
  ENQUIRY_LIMITS,
  formatPhone,
  getEnquiryServiceLabel,
  getEnquiryStatusLabel,
} from '../../config/enquiry.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import {
  deleteAdminEnquiry,
  fetchAdminEnquiry,
  saveAdminEnquiryNotes,
  setAdminEnquiryStatus,
} from '../../services/adminEnquiryService.js';
import { getErrorMessage } from '../../services/api.js';
import { customerTelHref, customerWhatsappHref } from '../../utils/contactLinks.js';
import { formatDateTime } from '../../utils/dates.js';

/** Status buttons offered for each current status. "Reopen" goes back to an open status. */
function statusActions(enquiry) {
  switch (enquiry.status) {
    case 'new':
      return [
        { to: 'contacted', label: 'Mark as contacted', primary: true },
        { to: 'in_progress', label: 'Move to in progress' },
        { to: 'converted', label: 'Mark as converted' },
        { to: 'closed', label: 'Close enquiry' },
      ];
    case 'contacted':
      return [
        { to: 'in_progress', label: 'Move to in progress', primary: true },
        { to: 'converted', label: 'Mark as converted' },
        { to: 'closed', label: 'Close enquiry' },
      ];
    case 'in_progress':
      return [
        { to: 'converted', label: 'Mark as converted', primary: true },
        { to: 'contacted', label: 'Back to contacted' },
        { to: 'closed', label: 'Close enquiry' },
      ];
    case 'converted':
      return [
        { to: 'closed', label: 'Close enquiry', primary: true },
        { to: 'in_progress', label: 'Reopen (in progress)' },
      ];
    case 'closed':
      return [{ to: enquiry.contactedAt ? 'contacted' : 'new', label: 'Reopen enquiry', primary: true }];
    default:
      return [];
  }
}

/** Suggested first WhatsApp message. Never includes internal notes. */
function followUpMessage(enquiry, businessName) {
  const firstName = enquiry.customerName.split(' ')[0];
  return `Hello ${firstName}, this is ${businessName}. Thank you for your enquiry about ${getEnquiryServiceLabel(
    enquiry.service,
  )}. When would be a good time to discuss your requirements?`;
}

function Panel({ title, id, children, className = '' }) {
  return (
    <section aria-labelledby={id} className={`border border-sand bg-white ${className}`}>
      <h2 id={id} className="border-b border-sand px-6 py-4 font-display text-2xl font-medium">
        {title}
      </h2>
      <div className="px-6 py-5">{children}</div>
    </section>
  );
}

function Detail({ label, children }) {
  return (
    <div className="py-3 sm:grid sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-stone">{label}</dt>
      <dd className="mt-1 text-sm break-words text-ink sm:mt-0">{children}</dd>
    </div>
  );
}

/** /admin/enquiries/:id: full enquiry, status changes, internal notes, follow-up and delete. */
export default function AdminEnquiryDetailPage() {
  const businessName = useSiteSettings().settings.business.businessName;
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: 'loading', enquiry: null, error: '' });
  const [notes, setNotes] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(null); // 'status' | 'notes' | null
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const enquiry = state.enquiry;
  usePageMeta({ title: `${enquiry ? enquiry.customerName : 'Enquiry'} | Admin`, noIndex: true });

  const load = useCallback(async () => {
    setState((previous) => ({ ...previous, status: 'loading', error: '' }));
    try {
      const loaded = await fetchAdminEnquiry(id);
      setState({ status: 'ready', enquiry: loaded, error: '' });
      setNotes(loaded.adminNotes);
    } catch (error) {
      setState({
        status: 'error',
        enquiry: null,
        error: error?.response?.status === 404 ? 'This enquiry no longer exists. It may have been deleted.' : getErrorMessage(error),
      });
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const notesDirty = enquiry && notes !== enquiry.adminNotes;

  // Warn before closing the tab with unsaved notes.
  useEffect(() => {
    if (!notesDirty) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [notesDirty]);

  const conflictNotice = (error) =>
    error?.response?.status === 409
      ? { type: 'error', message: getErrorMessage(error), reload: true }
      : { type: 'error', message: getErrorMessage(error) };

  const changeStatus = async (status) => {
    setBusy('status');
    setNotice(null);
    try {
      const result = await setAdminEnquiryStatus(enquiry.id, status, enquiry.version);
      // Keep any unsaved notes the admin is typing.
      setState((previous) => ({ ...previous, enquiry: result.data.enquiry }));
      setNotice({ type: 'success', message: result.message });
    } catch (error) {
      setNotice(conflictNotice(error));
    } finally {
      setBusy(null);
    }
  };

  const saveNotes = async (event) => {
    event.preventDefault();
    setBusy('notes');
    setNotice(null);
    try {
      const result = await saveAdminEnquiryNotes(enquiry.id, notes, enquiry.version);
      setState((previous) => ({ ...previous, enquiry: result.data.enquiry }));
      setNotes(result.data.enquiry.adminNotes);
      setNotice({ type: 'success', message: result.message });
    } catch (error) {
      setNotice(conflictNotice(error));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteAdminEnquiry(enquiry.id);
      navigate('/admin/enquiries', {
        replace: true,
        state: { flash: { type: 'success', message: `The enquiry from ${enquiry.customerName} was deleted.` } },
      });
    } catch (error) {
      setDeleting(false);
      setConfirmDelete(false);
      setNotice(conflictNotice(error));
    }
  };

  const backLink = (
    <Link to="/admin/enquiries" className="inline-flex min-h-11 items-center gap-2 text-xs tracking-[0.16em] text-stone uppercase hover:text-ink">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All enquiries
    </Link>
  );

  if (state.status === 'loading' && !enquiry) {
    return (
      <>
        {backLink}
        <Loader className="mt-6 border border-sand bg-white py-16" label="Loading enquiry" />
      </>
    );
  }

  if (!enquiry) {
    return (
      <>
        {backLink}
        <ErrorFallback
          title="Enquiry could not be loaded"
          message={state.error}
          onRetry={load}
          className="mt-6 border border-sand bg-white py-12"
        />
      </>
    );
  }

  const whatsapp = customerWhatsappHref(enquiry.phone, followUpMessage(enquiry, businessName));
  const deletable = DELETABLE_ENQUIRY_STATUSES.includes(enquiry.status);

  return (
    <>
      {backLink}

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Enquiry</p>
          <h1 className="mt-3 font-display text-4xl leading-tight font-medium break-words sm:text-5xl">{enquiry.customerName}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-stone">
            <EnquiryStatusBadge status={enquiry.status} />
            <span>Received {formatDateTime(enquiry.createdAt)}</span>
          </p>
        </div>
        <button type="button" onClick={load} disabled={state.status === 'loading'} className="btn-outline min-h-11 shrink-0 px-5">
          <RotateCcw className={`h-4 w-4 ${state.status === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" />
          Reload
        </button>
      </div>

      {notice && (
        <AdminNotice type={notice.type} onDismiss={() => setNotice(null)} className="mt-6">
          {notice.message}
          {notice.reload && (
            <>
              {' '}
              <button type="button" onClick={() => { setNotice(null); load(); }} className="font-medium underline underline-offset-4">
                Reload enquiry
              </button>
              {notesDirty && ' (your unsaved notes will be replaced; copy them first if you need them)'}
            </>
          )}
        </AdminNotice>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-6">
          <Panel title="Customer" id="customer-heading">
            <dl className="-my-3 divide-y divide-sand">
              <Detail label="Name">{enquiry.customerName}</Detail>
              <Detail label="Phone">
                <a href={customerTelHref(enquiry.phone)} className="text-bronze underline-offset-4 hover:underline">
                  {formatPhone(enquiry.phone)}
                </a>
              </Detail>
              <Detail label="Email">
                {enquiry.email ? (
                  <a href={`mailto:${enquiry.email}`} className="text-bronze underline-offset-4 hover:underline">
                    {enquiry.email}
                  </a>
                ) : (
                  <span className="text-stone">Not given</span>
                )}
              </Detail>
              <Detail label="Service">{getEnquiryServiceLabel(enquiry.service)}</Detail>
              <Detail label="Project location">{enquiry.location}</Detail>
              <Detail label="Received">{formatDateTime(enquiry.createdAt)}</Detail>
              <Detail label="First contacted">{enquiry.contactedAt ? formatDateTime(enquiry.contactedAt) : 'Not yet'}</Detail>
              <Detail label="Source">{enquiry.source === 'website' ? 'Website contact form' : enquiry.source}</Detail>
            </dl>
          </Panel>

          <Panel title="Message" id="message-heading">
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-ink">{enquiry.message}</p>
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Status" id="status-heading">
            <p className="text-sm text-stone">
              Current status: <strong className="font-medium text-ink">{getEnquiryStatusLabel(enquiry.status)}</strong>
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {statusActions(enquiry).map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => changeStatus(action.to)}
                  disabled={busy !== null}
                  className={`${action.primary ? 'btn-primary' : 'btn-outline'} min-h-11 w-full`}
                >
                  {action.label}
                </button>
              ))}
            </div>
            {busy === 'status' && (
              <p className="mt-3 text-xs text-stone" role="status">
                Updating status…
              </p>
            )}
          </Panel>

          <Panel title="Follow up" id="follow-up-heading">
            <div className="flex flex-col gap-2">
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-primary min-h-11 w-full">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> Open WhatsApp chat
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
              <a href={customerTelHref(enquiry.phone)} className="btn-outline min-h-11 w-full">
                <Phone className="h-4 w-4" aria-hidden="true" /> Call {formatPhone(enquiry.phone)}
              </a>
              {enquiry.email && (
                <a href={`mailto:${enquiry.email}`} className="btn-outline min-h-11 w-full">
                  <Mail className="h-4 w-4" aria-hidden="true" /> Email customer
                </a>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-stone">
              WhatsApp opens with a suggested greeting for you to review. Nothing is sent until you press send, and internal notes
              are never included.
            </p>
          </Panel>

          <Panel title="Internal notes" id="notes-heading">
            <form onSubmit={saveNotes}>
              <label htmlFor="adminNotes" className="sr-only">
                Internal notes
              </label>
              <textarea
                id="adminNotes"
                rows={6}
                value={notes}
                maxLength={ENQUIRY_LIMITS.adminNotes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Calls, site visits, quotes… Only admins can see these notes."
                className="input-field resize-y"
                aria-describedby="notes-help"
              />
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-stone">
                <span id="notes-help">{notesDirty ? 'Unsaved changes' : 'Visible to admins only.'}</span>
                <span aria-hidden="true">
                  {notes.length} / {ENQUIRY_LIMITS.adminNotes}
                </span>
              </div>
              <button type="submit" disabled={!notesDirty || busy !== null} className="btn-primary mt-4 min-h-11 w-full">
                <Save className="h-4 w-4" aria-hidden="true" />
                {busy === 'notes' ? 'Saving…' : 'Save notes'}
              </button>
            </form>
          </Panel>

          <section aria-labelledby="delete-heading" className="border border-red-200 bg-white px-6 py-5">
            <h2 id="delete-heading" className="font-display text-xl font-medium">
              Delete enquiry
            </h2>
            <p id="delete-help" className="mt-2 text-xs leading-relaxed text-stone">
              {deletable
                ? 'Permanently removes this enquiry and its notes. Use this for spam or finished enquiries.'
                : 'Only new or closed enquiries can be deleted. Close this enquiry first if you are sure you want to remove it.'}
            </p>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={!deletable || busy !== null}
              aria-describedby="delete-help"
              className="btn mt-4 min-h-11 w-full border border-red-700 text-red-700 hover:bg-red-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete enquiry
            </button>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete the enquiry from ${enquiry.customerName}?`}
        confirmLabel="Delete enquiry"
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      >
        This permanently removes the enquiry, the customer’s details and your internal notes. This cannot be undone.
      </ConfirmDialog>
    </>
  );
}
