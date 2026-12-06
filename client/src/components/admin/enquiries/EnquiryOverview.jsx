import { Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ENQUIRY_STATUS_OPTIONS, getEnquiryServiceLabel } from '../../../config/enquiry.js';
import { formatDateTime } from '../../../utils/dates.js';
import EnquiryStatusBadge from './EnquiryStatusBadge.jsx';

const dayLabel = (isoDay, options = { day: 'numeric', month: 'short' }) =>
  new Date(`${isoDay}T12:00:00`).toLocaleDateString('en-IN', options);
const plural = (count) => `${count} enquir${count === 1 ? 'y' : 'ies'}`;

/** Total + one tile per status; each tile opens the list filtered to that status. */
function StatusTiles({ stats }) {
  const tiles = [{ value: '', label: 'Total', count: stats.total }, ...ENQUIRY_STATUS_OPTIONS.map((s) => ({ ...s, count: stats.byStatus[s.value] ?? 0 }))];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {tiles.map((tile) => (
        <li key={tile.label}>
          <Link
            to={tile.value ? `/admin/enquiries?status=${tile.value}` : '/admin/enquiries'}
            className="block h-full border border-sand bg-white p-4 transition-colors hover:border-bronze"
          >
            <span className="block text-[0.65rem] tracking-[0.18em] text-stone uppercase">{tile.label}</span>
            <span className="mt-3 block font-display text-4xl leading-none text-ink">{tile.count}</span>
            <span className="sr-only"> enquiries. View list.</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * 14-day bar chart (one series, so no legend). Plain HTML/CSS: no chart library.
 * Bars sit on the baseline with rounded tops; hovering a bar shows its day and
 * count. Screen readers get the same numbers as a table.
 */
function TrendChart({ trend }) {
  const max = Math.max(1, ...trend.map((d) => d.count));
  const total = trend.reduce((sum, d) => sum + d.count, 0);

  return (
    <section aria-labelledby="enquiry-trend-heading" className="min-w-0 border border-sand bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="enquiry-trend-heading" className="font-display text-xl font-medium">
          Enquiries per day
        </h3>
        <p className="text-xs text-stone">Last 14 days · {plural(total)}</p>
      </div>

      <div aria-hidden="true" className="mt-6">
        <div className="relative flex h-36 items-end gap-0.5 border-b border-taupe">
          <span className="absolute top-0 right-0 left-0 border-t border-dashed border-sand" />
          <span className="absolute -top-2 left-0 bg-white pr-1 text-[0.65rem] text-stone">{max}</span>
          {trend.map((d) => (
            <div key={d.date} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
              <div
                className="w-full max-w-7 rounded-t bg-bronze transition-opacity group-hover:opacity-80"
                style={{ height: d.count ? `${(d.count / max) * 100}%` : '0' }}
              />
              <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap bg-ink px-2 py-1 text-xs text-ivory group-hover:block">
                {dayLabel(d.date)}: {plural(d.count)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between gap-4 text-[0.65rem] text-stone">
          <span>{dayLabel(trend[0].date)}</span>
          <span>Today</span>
        </div>
      </div>

      <table className="sr-only">
        <caption>Enquiries received per day, last 14 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Enquiries</th>
          </tr>
        </thead>
        <tbody>
          {trend.map((d) => (
            <tr key={d.date}>
              <th scope="row">{dayLabel(d.date, { dateStyle: 'medium' })}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function RecentEnquiries({ recent }) {
  return (
    <section aria-labelledby="recent-enquiries-heading" className="flex min-w-0 flex-col border border-sand bg-white">
      <div className="flex items-baseline justify-between gap-3 border-b border-sand px-6 py-4">
        <h3 id="recent-enquiries-heading" className="font-display text-xl font-medium">
          Recent enquiries
        </h3>
        <Link to="/admin/enquiries" className="text-xs text-bronze underline-offset-4 hover:underline">
          View all
        </Link>
      </div>
      {recent.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <Inbox className="h-6 w-6 text-taupe" aria-hidden="true" />
          <p className="mt-3 text-sm text-stone">No enquiries yet. New contact-form enquiries will appear here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-sand">
          {recent.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-4 px-6 py-3">
              <div className="min-w-0">
                <Link to={`/admin/enquiries/${e.id}`} className="block truncate text-sm font-medium text-ink underline-offset-4 hover:underline">
                  {e.customerName}
                </Link>
                <p className="mt-0.5 truncate text-xs text-stone">
                  {getEnquiryServiceLabel(e.service)} · {e.location} · {formatDateTime(e.createdAt)}
                </p>
              </div>
              <EnquiryStatusBadge status={e.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Enquiry statistics on the dashboard overview (real data from /api/admin/overview). */
export default function EnquiryOverview({ stats, refreshing = false }) {
  return (
    <section aria-labelledby="enquiries-heading" aria-busy={refreshing} className="mt-10">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="enquiries-heading" className="font-display text-2xl font-medium sm:text-3xl">
          Enquiries
        </h2>
        <Link to="/admin/enquiries?status=new" className="text-xs text-bronze underline-offset-4 hover:underline">
          {stats.byStatus.new > 0 ? `${plural(stats.byStatus.new)} waiting for a reply` : 'No new enquiries waiting'}
        </Link>
      </div>
      <StatusTiles stats={stats} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <TrendChart trend={stats.trend} />
        <RecentEnquiries recent={stats.recent} />
      </div>
    </section>
  );
}
