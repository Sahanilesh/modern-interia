import { Database, FolderKanban, Images, Inbox, MessageSquareQuote, RotateCcw, ShieldCheck, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import EnquiryOverview from '../../components/admin/enquiries/EnquiryOverview.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import { useAsyncData } from '../../hooks/useAsyncData.js';
import { useAuth } from '../../hooks/useAuth.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { fetchAdminOverview } from '../../services/adminService.js';
import { fetchHealth } from '../../services/healthService.js';

const MODULE_ICONS = { projects: FolderKanban, gallery: Images, enquiries: Inbox, testimonials: MessageSquareQuote, services: Wrench };
const countLink = 'text-ink underline-offset-4 hover:text-bronze hover:underline';

function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—');
const formatTime = (value) => (value ? value.toLocaleTimeString('en-IN', { timeStyle: 'medium' }) : '');

function formatUptime(totalSeconds) {
  if (!Number.isFinite(totalSeconds)) return '—';
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${minutes} min`;
  return minutes > 0 ? `${minutes} min` : 'Less than a minute';
}

/** Small coloured dot + text. tone: good | warn | bad | neutral */
function StatusText({ tone = 'neutral', children }) {
  const dot = { good: 'bg-emerald-600', warn: 'bg-amber-500', bad: 'bg-red-600', neutral: 'bg-taupe' }[tone];
  const text = { good: 'text-emerald-800', warn: 'text-amber-800', bad: 'text-red-700', neutral: 'text-ink' }[tone];
  return (
    <span className={`inline-flex items-center gap-2 ${text}`}>
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <dt className="text-sm text-stone">{label}</dt>
      <dd className="text-sm break-words text-ink sm:text-right">{children}</dd>
    </div>
  );
}

function Panel({ icon: Icon, title, id, children, footer }) {
  return (
    <section aria-labelledby={id} className="flex flex-col border border-sand bg-white">
      <div className="flex items-center gap-3 border-b border-sand px-6 py-4">
        <Icon className="h-5 w-5 text-bronze" aria-hidden="true" />
        <h2 id={id} className="font-display text-2xl font-medium">
          {title}
        </h2>
      </div>
      <div className="flex-1 px-6 py-2">{children}</div>
      {footer && <div className="border-t border-sand px-6 py-3 text-xs text-stone">{footer}</div>}
    </section>
  );
}

function ContentSummary({ overview }) {
  if (overview.status === 'loading' && !overview.data) {
    return <Loader className="py-10" label="Loading overview" />;
  }
  if (overview.status === 'error' && !overview.data) {
    return (
      <ErrorFallback
        title="Overview unavailable"
        message={overview.error}
        onRetry={overview.reload}
        className="border border-sand bg-white py-10"
      />
    );
  }

  const modules = overview.data?.modules ?? [];
  if (modules.length === 0) {
    return <p className="border border-sand bg-white px-6 py-10 text-center text-sm text-stone">No content modules to show yet.</p>;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {modules.map((module) => {
        const Icon = MODULE_ICONS[module.key] ?? FolderKanban;
        return (
          <li key={module.key} className="flex flex-col border border-sand bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3 text-sm font-medium text-ink">
                <Icon className="h-5 w-5 text-bronze" aria-hidden="true" />
                {module.label}
              </span>
              {!module.available && (
                <span className="border border-gold/60 px-2 py-0.5 text-[0.6rem] font-medium tracking-[0.2em] text-bronze uppercase">
                  Coming soon
                </span>
              )}
            </div>
            {module.available && module.count !== null ? (
              <>
                <p className="mt-6 font-display text-5xl leading-none">{module.count}</p>
                <p className="mt-3 text-xs leading-relaxed text-stone">
                  {module.published !== undefined && (
                    <>
                      <Link to={`/admin/${module.key}?status=published`} className={countLink}>
                        {module.published} published
                      </Link>
                      {' · '}
                      <Link to={`/admin/${module.key}?status=draft`} className={countLink}>
                        {module.drafts} draft{module.drafts === 1 ? '' : 's'}
                      </Link>
                      {' · '}
                    </>
                  )}
                  {module.new !== undefined && `${module.new} new · `}
                  <Link to={`/admin/${module.key}`} className="text-bronze underline-offset-4 hover:underline">
                    Manage {module.label.toLowerCase()}
                  </Link>
                </p>
              </>
            ) : (
              <>
                <p aria-hidden="true" className="mt-6 font-display text-5xl leading-none text-taupe">
                  —
                </p>
                <p className="mt-3 text-xs leading-relaxed text-stone">
                  <span className="sr-only">No count yet. </span>
                  The count will appear here once the {module.label.toLowerCase()} module is built.
                </p>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SystemStatus({ health, overview }) {
  const h = health.data;
  const system = overview.data?.system;
  const apiUnreachable = health.status === 'error' && !h;

  return (
    <Panel
      icon={Database}
      title="System status"
      id="system-status-heading"
      footer={
        health.status === 'loading'
          ? 'Checking…'
          : health.updatedAt && `Live data from the API · checked at ${formatTime(health.updatedAt)}`
      }
    >
      {health.status === 'loading' && !h ? (
        <Loader className="py-10" label="Checking status" />
      ) : (
        <dl className="divide-y divide-sand">
          <Row label="API">
            {apiUnreachable ? (
              <StatusText tone="bad">Unreachable</StatusText>
            ) : (
              <StatusText tone={h.status === 'ok' ? 'good' : 'warn'}>{h.status === 'ok' ? 'Online' : 'Degraded'}</StatusText>
            )}
          </Row>
          <Row label="Database">
            {apiUnreachable ? (
              <StatusText>Unknown</StatusText>
            ) : (
              <StatusText tone={h.database === 'connected' ? 'good' : 'bad'}>
                {h.database.charAt(0).toUpperCase() + h.database.slice(1)}
              </StatusText>
            )}
          </Row>
          <Row label="Database name">{system?.databaseName ?? '—'}</Row>
          <Row label="Environment">{h?.environment ?? '—'}</Row>
          <Row label="Server uptime">{h ? formatUptime(h.uptimeSeconds) : '—'}</Row>
          <Row label="Image storage (Cloudinary)">
            {system ? (
              <StatusText tone={system.imageStorageConfigured ? 'neutral' : 'warn'}>
                {system.imageStorageConfigured ? 'Settings present · used for project, gallery and service photos' : 'Not configured · photo uploads unavailable'}
              </StatusText>
            ) : (
              '—'
            )}
          </Row>
        </dl>
      )}
      {apiUnreachable && (
        <p role="alert" className="pb-4 text-sm text-red-700">
          {health.error}
        </p>
      )}
    </Panel>
  );
}

function AccountPanel({ admin }) {
  return (
    <Panel
      icon={ShieldCheck}
      title="Your account"
      id="account-heading"
      footer="Logging out ends your session on every device."
    >
      <dl className="divide-y divide-sand">
        <Row label="Email">{admin?.email ?? '—'}</Row>
        <Row label="Role">Administrator</Row>
        <Row label="Last sign-in">{formatDateTime(admin?.lastLoginAt)}</Row>
        <Row label="Account created">{formatDate(admin?.createdAt)}</Row>
      </dl>
    </Panel>
  );
}

/** /admin: the dashboard landing page, built only from real API data. */
export default function AdminOverviewPage() {
  usePageMeta({ title: 'Dashboard', noIndex: true });
  const { admin: sessionAdmin } = useAuth();
  const overview = useAsyncData(fetchAdminOverview);
  const health = useAsyncData(fetchHealth);
  const admin = overview.data?.admin ?? sessionAdmin;
  const refreshing = overview.status === 'loading' || health.status === 'loading';

  const refresh = () => {
    overview.reload();
    health.reload();
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Overview"
        title={greeting()}
        description={`Welcome back${admin?.email ? `, ${admin.email}` : ''}. Here is the current state of your website and dashboard.`}
      >
        <button type="button" onClick={refresh} disabled={refreshing} className="btn-outline min-h-11 px-5">
          <RotateCcw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          {refreshing ? 'Refreshing' : 'Refresh'}
        </button>
      </AdminPageHeader>

      <section aria-labelledby="content-heading" className="mt-10">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="content-heading" className="font-display text-2xl font-medium sm:text-3xl">
            Website content
          </h2>
          <p className="text-xs text-stone">Live counts from the database.</p>
        </div>
        <ContentSummary overview={overview} />
      </section>

      {overview.data?.enquiries && <EnquiryOverview stats={overview.data.enquiries} refreshing={overview.status === 'loading'} />}

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <SystemStatus health={health} overview={overview} />
        <AccountPanel admin={admin} />
      </div>
    </>
  );
}
