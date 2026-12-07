import { CheckCircle2, Save } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { SETTINGS_IMAGES, SETTINGS_LIMITS } from '../../../config/settings.js';
import { saveAdminSettingsSection } from '../../../services/adminSettingsService.js';
import { getErrorMessage } from '../../../services/api.js';
import AdminNotice from '../AdminNotice.jsx';
import ConfirmDialog from '../ConfirmDialog.jsx';
import SettingsImageField from './SettingsImageField.jsx';

/** Label + control + hint/error, consistent with the other admin forms. */
export function SettingsField({ id, label, hint, error, required, counter, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs tracking-[0.2em] text-stone uppercase">
        {label}
        {required && (
          <span aria-hidden="true" className="text-bronze">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      <div className="mt-1.5 flex justify-between gap-4 text-xs">
        {error ? (
          <p id={`${id}-error`} className="text-red-700">
            {error}
          </p>
        ) : (
          <p id={`${id}-hint`} className="text-stone">
            {hint}
          </p>
        )}
        {counter && <span className="shrink-0 text-stone tabular-nums">{counter}</span>}
      </div>
    </div>
  );
}

const pick = (source, names) => Object.fromEntries(names.map((name) => [name, source?.[name] ?? '']));
const imageStateFrom = (values, images) =>
  Object.fromEntries(images.map((field) => [field, { file: null, preview: null, remove: false, alt: values?.[field]?.alt ?? '', error: '', altError: '' }]));

/**
 * One settings card: a set of fields (and images) from ONE settings section,
 * with its own Save button. Only this card's fields are sent, so saving it
 * never changes anything else.
 *
 *   segment    URL segment (business, homepage, ..., business-hours)
 *   values     the section's saved values (from the server)
 *   onSaved    (settings, message, warnings) after a successful save
 *   onDirty    (dirty: boolean) whenever there are unsaved changes or not
 */
export default function SettingsCard({ id, title, description, segment, fields = [], images = [], imageHints = {}, imagePreviewClass = {}, values, onSaved, onDirty }) {
  const names = fields.map((f) => f.name);
  const defaults = useMemo(() => pick(values, names), [values]); // eslint-disable-line react-hooks/exhaustive-deps
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    watch,
    formState: { errors, isDirty },
  } = useForm({ defaultValues: defaults, mode: 'onTouched' });
  const [imageState, setImageState] = useState(() => imageStateFrom(values, images));
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null);
  const [status, setStatus] = useState(null); // { type, message, warnings }
  const [confirm, setConfirm] = useState(null); // pending form values awaiting confirmation
  const savingRef = useRef(false);

  // New saved values (after this or another card saved): start from them again.
  useEffect(() => {
    reset(defaults);
    setImageState(imageStateFrom(values, images));
  }, [defaults]); // eslint-disable-line react-hooks/exhaustive-deps

  const imagesDirty = images.some((field) => {
    const s = imageState[field];
    const rule = SETTINGS_IMAGES[field];
    return s.file || s.remove || (rule.altField && values?.[field] && s.alt !== (values[field].alt ?? ''));
  });
  const dirty = isDirty || Boolean(imagesDirty);
  useEffect(() => onDirty?.(dirty), [dirty, onDirty]);

  const watched = watch();
  const setImage = (field, next) => setImageState((prev) => ({ ...prev, [field]: next }));

  async function save(formValues) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setStatus(null);
    const payload = {};
    for (const field of fields) payload[field.name] = String(formValues[field.name] ?? '').trim();
    const files = {};
    for (const field of images) {
      const { removeFlag, altField } = SETTINGS_IMAGES[field];
      const s = imageState[field];
      if (s.file) files[field] = s.file;
      else if (s.remove) payload[removeFlag] = true;
      if (altField && (s.file || (values?.[field] && !s.remove))) payload[altField] = s.alt.trim();
    }
    try {
      const response = await saveAdminSettingsSection(segment, payload, files, Object.keys(files).length ? setProgress : undefined);
      setStatus({ type: 'success', message: response.message, warnings: response.warnings });
      onSaved(response.data.settings, response.message, response.warnings);
    } catch (err) {
      const details = err.response?.data?.details ?? {};
      let focused = false;
      for (const [key, message] of Object.entries(details)) {
        if (names.includes(key)) {
          setError(key, { type: 'server', message });
          if (!focused) setFocus(key);
          focused = true;
        } else if (SETTINGS_IMAGES[key]) {
          setImage(key, { ...imageState[key], error: message });
        } else {
          const imageForAlt = images.find((f) => SETTINGS_IMAGES[f].altField === key);
          if (imageForAlt) setImage(imageForAlt, { ...imageState[imageForAlt], altError: message });
          else if (key === 'files' && images.length === 1) setImage(images[0], { ...imageState[images[0]], error: message });
        }
      }
      setStatus({ type: 'error', message: getErrorMessage(err, 'Settings could not be saved. Please try again.') });
    } finally {
      savingRef.current = false;
      setSaving(false);
      setProgress(null);
    }
  }

  function onSubmit(formValues) {
    for (const field of images) {
      const s = imageState[field];
      if (SETTINGS_IMAGES[field].altField && s.alt.length > SETTINGS_LIMITS.alt) {
        setImage(field, { ...s, altError: `Alt text must be at most ${SETTINGS_LIMITS.alt} characters.` });
        return;
      }
    }
    // Replacing or removing a saved image deletes it from storage: ask first.
    const destructive = images.filter((field) => values?.[field] && (imageState[field].file || imageState[field].remove));
    if (destructive.length > 0) {
      setConfirm({ formValues, destructive });
      return;
    }
    save(formValues);
  }

  const describedBy = (name, hint) => (errors[name] ? `${name}-error` : hint ? `${name}-hint` : undefined);

  return (
    <section id={id} className="border border-sand bg-white" aria-labelledby={`${id}-title`}>
      <header className="border-b border-sand px-5 py-4 sm:px-6">
        <h2 id={`${id}-title`} className="font-display text-2xl font-medium">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-stone">{description}</p>}
      </header>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="space-y-6 px-5 py-6 sm:px-6">
          {fields.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {fields.map((field) => {
                const value = String(watched[field.name] ?? '');
                const rules = {
                  maxLength: { value: field.max, message: `${field.label} must be at most ${field.max} characters.` },
                  validate: (v, all) => {
                    const trimmed = String(v ?? '').trim();
                    if (field.required && !trimmed) return `${field.label} is required.`;
                    return field.validate ? field.validate(String(v ?? ''), all) : true;
                  },
                };
                const common = {
                  id: field.name,
                  disabled: saving,
                  'aria-invalid': Boolean(errors[field.name]),
                  'aria-describedby': describedBy(field.name, field.hint),
                  'aria-required': field.required || undefined,
                  ...register(field.name, rules),
                };
                const wide = field.type === 'textarea';
                return (
                  <div key={field.name} className={wide ? 'md:col-span-2' : ''}>
                    <SettingsField
                      id={field.name}
                      label={field.label}
                      hint={field.hint}
                      required={field.required}
                      error={errors[field.name]?.message}
                      counter={wide || field.max <= 80 ? `${value.length}/${field.max}` : null}
                    >
                      {field.type === 'textarea' ? (
                        <textarea rows={field.rows ?? 3} className="input-field resize-y" {...common} />
                      ) : (
                        <input type={field.type} placeholder={field.placeholder} className="input-field" {...common} />
                      )}
                    </SettingsField>
                  </div>
                );
              })}
            </div>
          )}

          {images.map((field) => (
            <SettingsImageField
              key={field}
              field={field}
              saved={values?.[field] ?? null}
              state={imageState[field]}
              onChange={(next) => setImage(field, next)}
              hint={imageHints[field]}
              previewClassName={imagePreviewClass[field]}
              disabled={saving}
            />
          ))}
        </div>

        <footer className="flex flex-col gap-4 border-t border-sand bg-paper px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div aria-live="polite" className="min-h-5 text-sm">
            {saving && progress !== null && (
              <div className="w-48">
                <p className="text-xs text-stone">Uploading… {progress}%</p>
                <div className="mt-1 h-1 bg-sand" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                  <div className="h-1 bg-bronze transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
            {!saving && status?.type === 'success' && !dirty && (
              <p className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {status.message}
              </p>
            )}
            {!saving && dirty && <p className="text-bronze">Unsaved changes</p>}
          </div>
          <button type="submit" className="btn-primary min-h-11" disabled={saving || !dirty}>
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
        {status?.warnings?.length > 0 && (
          <div className="px-5 pb-5 sm:px-6">
            <AdminNotice type="warning" onDismiss={() => setStatus({ ...status, warnings: [] })}>
              {status.warnings.join(' ')}
            </AdminNotice>
          </div>
        )}
      </form>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={
          confirm?.destructive.length === 1
            ? `${imageState[confirm.destructive[0]].remove ? 'Remove' : 'Replace'} the current ${SETTINGS_IMAGES[confirm.destructive[0]].label.toLowerCase()}?`
            : 'Replace or remove the current images?'
        }
        confirmLabel={confirm && confirm.destructive.every((f) => imageState[f].remove) ? 'Remove and save' : 'Replace and save'}
        busyLabel="Saving…"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const pending = confirm;
          setConfirm(null);
          save(pending.formValues);
        }}
      >
        The current image will be deleted from image storage after the new settings are saved. This cannot be undone.
      </ConfirmDialog>
    </section>
  );
}
