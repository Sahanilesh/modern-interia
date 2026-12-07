import { CheckCircle2, Copy, Save } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DAYS_OF_WEEK, SETTINGS_LIMITS } from '../../../config/settings.js';
import { saveAdminSettingsSection } from '../../../services/adminSettingsService.js';
import { getErrorMessage } from '../../../services/api.js';
import AdminNotice from '../AdminNotice.jsx';

const LABELS = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday' };
const WEEKDAYS = [1, 2, 3, 4]; // Tuesday-Friday (copied from Monday)

const toForm = (hours) => ({
  showOnWebsite: Boolean(hours?.showOnWebsite),
  days: DAYS_OF_WEEK.map((day) => {
    const saved = hours?.days?.find((d) => d.day === day) ?? {};
    return { day, isOpen: Boolean(saved.isOpen), opensAt: saved.opensAt ?? '', closesAt: saved.closesAt ?? '', note: saved.note ?? '' };
  }),
});

/**
 * Settings > Business hours: a separate schedule for each day (open or closed,
 * opening and closing time, optional note such as "By appointment"), and
 * whether the hours are shown on the Contact page at all.
 */
export default function BusinessHoursCard({ values, onSaved, onDirty }) {
  const defaults = useMemo(() => toForm(values), [values]);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm({ defaultValues: defaults, mode: 'onTouched' });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const savingRef = useRef(false);

  useEffect(() => reset(defaults), [defaults, reset]);
  useEffect(() => onDirty?.(isDirty), [isDirty, onDirty]);
  const days = watch('days');

  function copyMonday() {
    const monday = getValues('days.0');
    for (const i of WEEKDAYS) {
      for (const key of ['isOpen', 'opensAt', 'closesAt']) setValue(`days.${i}.${key}`, monday[key], { shouldDirty: true });
    }
  }

  async function onSubmit(form) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setStatus(null);
    const payload = {
      showOnWebsite: form.showOnWebsite,
      days: form.days.map((d) => ({
        day: d.day,
        isOpen: d.isOpen,
        opensAt: d.isOpen ? d.opensAt : '',
        closesAt: d.isOpen ? d.closesAt : '',
        note: d.note.trim(),
      })),
    };
    try {
      const response = await saveAdminSettingsSection('business-hours', payload);
      setStatus({ type: 'success', message: response.message });
      onSaved(response.data.settings, response.message);
    } catch (err) {
      for (const [key, message] of Object.entries(err.response?.data?.details ?? {})) {
        if (/^days\.\d+\.(opensAt|closesAt|note)$/.test(key)) setError(key, { type: 'server', message });
      }
      setStatus({ type: 'error', message: getErrorMessage(err, 'Business hours could not be saved. Please try again.') });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const timeRules = (i, which) => ({
    validate: (value) => {
      const day = getValues(`days.${i}`);
      if (!day.isOpen) return true;
      if (!value) return which === 'opensAt' ? 'Enter the opening time.' : 'Enter the closing time.';
      if (which === 'closesAt' && day.opensAt && value <= day.opensAt) return 'Closing time must be after the opening time.';
      return true;
    },
    deps: which === 'opensAt' ? [`days.${i}.closesAt`] : undefined,
  });

  return (
    <section id="settings-hours" className="border border-sand bg-white" aria-labelledby="settings-hours-title">
      <header className="border-b border-sand px-5 py-4 sm:px-6">
        <h2 id="settings-hours-title" className="font-display text-2xl font-medium">
          Business hours
        </h2>
        <p className="mt-1 text-sm text-stone">Set each day separately. Times use the 24-hour clock; visitors see them as am/pm.</p>
      </header>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="space-y-6 px-5 py-6 sm:px-6">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-bronze" disabled={saving} {...register('showOnWebsite')} />
            <span>
              <span className="block text-sm font-medium text-ink">Show business hours on the website</span>
              <span className="block text-xs text-stone">When this is off, no hours are shown anywhere (the Contact page shows only the contact details).</span>
            </span>
          </label>

          <button type="button" onClick={copyMonday} className="btn-outline min-h-11 px-4" disabled={saving}>
            <Copy className="h-4 w-4" aria-hidden="true" /> Copy Monday to Tuesday–Friday
          </button>

          <ul className="divide-y divide-sand border-y border-sand">
            {DAYS_OF_WEEK.map((day, i) => {
              const open = days?.[i]?.isOpen;
              const err = errors.days?.[i] ?? {};
              return (
                <li key={day} className="grid gap-3 py-4 sm:grid-cols-[9rem_6rem_1fr] sm:items-start">
                  <p className="pt-2 font-medium text-ink" id={`day-${day}`}>
                    {LABELS[day]}
                  </p>
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input type="checkbox" className="h-4 w-4 accent-bronze" disabled={saving} {...register(`days.${i}.isOpen`)} aria-describedby={`day-${day}`} />
                    Open
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[8rem_8rem_1fr]">
                    {open ? (
                      <>
                        <div>
                          <label htmlFor={`${day}-opens`} className="mb-1 block text-xs text-stone">
                            {LABELS[day]} opens
                          </label>
                          <input
                            id={`${day}-opens`}
                            type="time"
                            className="input-field"
                            disabled={saving}
                            aria-invalid={Boolean(err.opensAt)}
                            {...register(`days.${i}.opensAt`, timeRules(i, 'opensAt'))}
                          />
                          {err.opensAt && <p className="mt-1 text-xs text-red-700">{err.opensAt.message}</p>}
                        </div>
                        <div>
                          <label htmlFor={`${day}-closes`} className="mb-1 block text-xs text-stone">
                            {LABELS[day]} closes
                          </label>
                          <input
                            id={`${day}-closes`}
                            type="time"
                            className="input-field"
                            disabled={saving}
                            aria-invalid={Boolean(err.closesAt)}
                            {...register(`days.${i}.closesAt`, timeRules(i, 'closesAt'))}
                          />
                          {err.closesAt && <p className="mt-1 text-xs text-red-700">{err.closesAt.message}</p>}
                        </div>
                      </>
                    ) : (
                      <p className="pt-2 text-sm text-stone sm:col-span-2 lg:col-span-2">Closed</p>
                    )}
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label htmlFor={`${day}-note`} className="mb-1 block text-xs text-stone">
                        {LABELS[day]} note (optional)
                      </label>
                      <input
                        id={`${day}-note`}
                        type="text"
                        className="input-field"
                        placeholder={open ? 'e.g. Site visits by appointment' : 'e.g. Closed for site visits'}
                        maxLength={SETTINGS_LIMITS.dayNote}
                        disabled={saving}
                        {...register(`days.${i}.note`)}
                      />
                      {err.note && <p className="mt-1 text-xs text-red-700">{err.note.message}</p>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <footer className="flex flex-col gap-4 border-t border-sand bg-paper px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div aria-live="polite" className="min-h-5 text-sm">
            {!saving && status?.type === 'success' && !isDirty && (
              <p className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {status.message}
              </p>
            )}
            {!saving && isDirty && <p className="text-bronze">Unsaved changes</p>}
          </div>
          <button type="submit" className="btn-primary min-h-11" disabled={saving || !isDirty}>
            <Save className="h-4 w-4" aria-hidden="true" /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </footer>
        {status?.type === 'error' && (
          <div className="px-5 pb-5 sm:px-6">
            <AdminNotice type="error" onDismiss={() => setStatus(null)}>
              {status.message}
            </AdminNotice>
          </div>
        )}
      </form>
    </section>
  );
}
