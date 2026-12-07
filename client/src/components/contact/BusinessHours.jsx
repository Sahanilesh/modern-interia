import { useSiteSettings } from '../../hooks/useSiteSettings.js';

const DAY_LABELS = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

/** "18:30" -> "6:30 pm" */
export function formatTime(value) {
  const [h, m] = value.split(':').map(Number);
  const suffix = h < 12 ? 'am' : 'pm';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * Opening hours from the settings, one row per day. Shown only when the admin
 * has chosen to show business hours on the website; otherwise renders nothing.
 */
export default function BusinessHours({ className = '' }) {
  const { settings } = useSiteSettings();
  const { showOnWebsite, days } = settings.hours;
  if (!showOnWebsite || days.length === 0) return null;

  return (
    <section className={className} aria-labelledby="business-hours-title">
      <h3 id="business-hours-title" className="text-[0.68rem] font-medium tracking-[0.25em] text-stone uppercase">
        Business hours
      </h3>
      <dl className="mt-4 divide-y divide-sand border-y border-sand text-sm">
        {days.map(({ day, isOpen, opensAt, closesAt, note }) => (
          <div key={day} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
            <dt className="text-ink">{DAY_LABELS[day]}</dt>
            <dd className="text-right text-stone">
              <span className="block">{isOpen ? `${formatTime(opensAt)} – ${formatTime(closesAt)}` : 'Closed'}</span>
              {note && <span className="block text-xs text-stone/80">{note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
