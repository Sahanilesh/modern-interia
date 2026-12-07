import { ArrowLeft, Save, Star, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import TestimonialCard from '../../components/testimonials/TestimonialCard.jsx';
import { PROJECT_TYPE_SUGGESTIONS, TESTIMONIAL_LIMITS as L } from '../../config/testimonials.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import {
  createAdminTestimonial,
  deleteAdminTestimonial,
  fetchAdminTestimonial,
  updateAdminTestimonial,
} from '../../services/adminTestimonialService.js';
import { getErrorMessage } from '../../services/api.js';

const FORM_FIELDS = [
  'customerName',
  'designation',
  'review',
  'rating',
  'projectType',
  'location',
  'status',
  'featured',
  'displayOrder',
  'permissionConfirmed',
];
// New testimonials are drafts, not featured, with no rating chosen yet.
const EMPTY_VALUES = {
  customerName: '',
  designation: '',
  review: '',
  rating: '',
  projectType: '',
  location: '',
  status: 'draft',
  featured: false,
  displayOrder: 0,
  permissionConfirmed: false,
};
const PERMISSION_MESSAGE = 'Confirm this is a genuine review that the client agreed to share before publishing it.';

const toFormValues = (t) => ({
  customerName: t.customerName,
  designation: t.designation ?? '',
  review: t.review,
  rating: String(t.rating),
  projectType: t.projectType ?? '',
  location: t.location ?? '',
  status: t.status,
  featured: Boolean(t.featured),
  displayOrder: t.displayOrder ?? 0,
  permissionConfirmed: Boolean(t.permissionConfirmed),
});

const required = (label) => (v) => String(v ?? '').trim().length > 0 || `${label} is required.`;
const maxLength = (label, max) => ({ value: max, message: `${label} must be at most ${max} characters.` });

function Field({ id, label, hint, error, required: isRequired, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs tracking-[0.2em] text-stone uppercase">
        {label}
        {isRequired && (
          <span aria-hidden="true" className="text-bronze">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function Panel({ title, children, className = '' }) {
  return (
    <section className={`border border-sand bg-white ${className}`} aria-label={title}>
      <h2 className="border-b border-sand px-5 py-4 font-display text-2xl font-medium sm:px-6">{title}</h2>
      <div className="space-y-6 px-5 py-6 sm:px-6">{children}</div>
    </section>
  );
}

/** /admin/testimonials/new and /admin/testimonials/:id/edit */
export default function AdminTestimonialFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  usePageMeta({ title: `${isEdit ? 'Edit testimonial' : 'Add testimonial'} | Admin`, noIndex: true });

  const [load, setLoad] = useState({ status: isEdit ? 'loading' : 'ready', testimonial: null, error: '' });
  const [formError, setFormError] = useState('');
  const [confirm, setConfirm] = useState(null); // 'discard' | 'delete'
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ defaultValues: EMPTY_VALUES });
  const values = watch();
  const reviewLength = values.review?.length ?? 0;
  const rating = Number(values.rating) || 0;

  // Fields are disabled while saving and cannot take focus, so the field to
  // focus after a failed save is focused once the form is enabled again.
  const [focusTarget, setFocusTarget] = useState(null);
  useEffect(() => {
    if (isSubmitting || !focusTarget) return;
    setFocus(focusTarget);
    setFocusTarget(null);
  }, [isSubmitting, focusTarget, setFocus]);

  // Warn before closing the tab or reloading with unsaved changes.
  useEffect(() => {
    if (!isDirty || saved) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty, saved]);

  const fetchItem = useCallback(async () => {
    setLoad({ status: 'loading', testimonial: null, error: '' });
    try {
      const testimonial = await fetchAdminTestimonial(id);
      reset(toFormValues(testimonial));
      setLoad({ status: 'ready', testimonial, error: '' });
    } catch (error) {
      setLoad({ status: error?.response?.status === 404 ? 'not-found' : 'error', testimonial: null, error: getErrorMessage(error) });
    }
  }, [id, reset]);

  useEffect(() => {
    if (isEdit) fetchItem();
  }, [isEdit, fetchItem]);

  const applyServerErrors = (error) => {
    const details = error?.response?.data?.details ?? {};
    const general = [];
    let firstField = null;
    Object.entries(details).forEach(([key, message]) => {
      const field = key.split('.')[0];
      if (FORM_FIELDS.includes(field)) {
        setError(field, { type: 'server', message });
        firstField ??= field;
      } else general.push(message);
    });
    setFormError([getErrorMessage(error, 'The testimonial could not be saved.'), ...general].join(' '));
    if (firstField) setFocusTarget(firstField);
  };

  const onSubmit = async (form) => {
    setFormError('');
    const payload = {
      customerName: form.customerName,
      designation: form.designation,
      review: form.review,
      rating: Number(form.rating),
      projectType: form.projectType,
      location: form.location,
      status: form.status,
      featured: Boolean(form.featured),
      displayOrder: Number(form.displayOrder) || 0,
      permissionConfirmed: Boolean(form.permissionConfirmed),
    };
    try {
      const result = isEdit ? await updateAdminTestimonial(id, payload) : await createAdminTestimonial(payload);
      const t = result.data.testimonial;
      setSaved(true);
      const verb = isEdit ? 'saved' : 'added';
      navigate('/admin/testimonials', {
        state: {
          flash: {
            type: 'success',
            message: `The testimonial from “${t.customerName}” was ${verb}${t.status === 'published' ? ' and is live on the homepage' : ' as a draft'}.`,
          },
        },
      });
    } catch (error) {
      applyServerErrors(error);
    }
  };

  const busy = isSubmitting || deleting;
  const cancel = () => (isDirty ? setConfirm('discard') : navigate('/admin/testimonials'));

  const deleteItem = async () => {
    setDeleting(true);
    try {
      await deleteAdminTestimonial(id);
      setSaved(true);
      navigate('/admin/testimonials', {
        state: { flash: { type: 'success', message: `The testimonial from “${load.testimonial.customerName}” was deleted.` } },
      });
    } catch (error) {
      setConfirm(null);
      setFormError(getErrorMessage(error));
      setDeleting(false);
    }
  };

  if (load.status === 'loading') return <Loader className="py-24" label="Loading testimonial" />;
  if (load.status === 'not-found' || load.status === 'error') {
    return (
      <ErrorFallback
        title={load.status === 'not-found' ? 'Testimonial not found' : 'Testimonial could not be loaded'}
        message={load.status === 'not-found' ? 'It may have been deleted.' : load.error}
        onRetry={load.status === 'error' ? fetchItem : undefined}
        className="border border-sand bg-white"
      />
    );
  }

  const describedBy = (name, hint) => (errors[name] ? `${name}-error` : hint ? `${name}-hint` : undefined);
  const inputProps = (name, hint) => ({ id: name, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': describedBy(name, hint) });
  const previewReady = values.customerName?.trim() && values.review?.trim() && rating > 0;

  return (
    <>
      <Link to="/admin/testimonials" className="inline-flex min-h-11 items-center gap-2 text-xs tracking-[0.18em] text-stone uppercase hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All testimonials
      </Link>
      <div className="mt-2">
        <AdminPageHeader
          eyebrow="Testimonials"
          title={isEdit ? 'Edit testimonial' : 'Add testimonial'}
          description={
            isEdit
              ? `From ${load.testimonial.customerName}`
              : 'Enter a review a client has given you. It is saved as a draft unless you choose Published.'
          }
        />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8">
        {formError && (
          <AdminNotice type="error" className="mb-6" onDismiss={() => setFormError('')}>
            {formError}
          </AdminNotice>
        )}

        <fieldset disabled={busy} className="grid gap-6 xl:grid-cols-[1fr_420px]">
          <div className="space-y-6">
            <Panel title="Client and review">
              <div className="grid gap-6 sm:grid-cols-2">
                <Field id="customerName" label="Customer name" required error={errors.customerName?.message}>
                  <input
                    type="text"
                    autoComplete="off"
                    className="input-field"
                    maxLength={L.customerName}
                    {...inputProps('customerName')}
                    {...register('customerName', {
                      validate: required('Customer name'),
                      maxLength: maxLength('Customer name', L.customerName),
                    })}
                  />
                </Field>
                <Field id="designation" label="Designation" hint="Optional. For example: Homeowner, or Director, Acme Ltd." error={errors.designation?.message}>
                  <input
                    type="text"
                    autoComplete="off"
                    className="input-field"
                    maxLength={L.designation}
                    {...inputProps('designation', true)}
                    {...register('designation', { maxLength: maxLength('Designation', L.designation) })}
                  />
                </Field>
              </div>

              <Field
                id="review"
                label="Review"
                required
                hint={`Use the client’s own words. ${L.reviewMin}–${L.review} characters; a blank line starts a new paragraph.`}
                error={errors.review?.message}
              >
                <textarea
                  rows={7}
                  className="input-field"
                  maxLength={L.review}
                  {...inputProps('review', true)}
                  {...register('review', {
                    validate: (v) => {
                      const text = v.trim();
                      if (!text) return 'Review is required.';
                      return text.length >= L.reviewMin || `Review must be at least ${L.reviewMin} characters.`;
                    },
                    maxLength: maxLength('Review', L.review),
                  })}
                />
                <p className="mt-1 text-right text-xs text-stone" aria-live="polite">
                  {reviewLength} / {L.review}
                </p>
              </Field>

              <fieldset aria-describedby={errors.rating ? 'rating-error' : undefined}>
                <legend className="mb-2 block text-xs tracking-[0.2em] text-stone uppercase">
                  Rating
                  <span aria-hidden="true" className="text-bronze">
                    {' '}
                    *
                  </span>
                </legend>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <label
                      key={value}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bronze"
                    >
                      <input
                        type="radio"
                        value={String(value)}
                        className="sr-only"
                        {...register('rating', { required: 'Choose a rating from 1 to 5 stars.' })}
                      />
                      <Star
                        className={`h-7 w-7 transition-colors ${value <= rating ? 'fill-gold text-gold' : 'text-taupe'}`}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span className="sr-only">
                        {value} star{value === 1 ? '' : 's'}
                      </span>
                    </label>
                  ))}
                  <span className="ml-3 text-sm text-stone">{rating ? `${rating} out of 5` : 'Not chosen'}</span>
                </div>
                {errors.rating && (
                  <p id="rating-error" className="mt-1.5 text-xs text-red-600">
                    {errors.rating.message}
                  </p>
                )}
              </fieldset>

              <div className="grid gap-6 sm:grid-cols-2">
                <Field id="projectType" label="Project type" hint="Optional. Pick a suggestion or type your own." error={errors.projectType?.message}>
                  <input
                    type="text"
                    list="project-type-suggestions"
                    autoComplete="off"
                    className="input-field"
                    maxLength={L.projectType}
                    {...inputProps('projectType', true)}
                    {...register('projectType', { maxLength: maxLength('Project type', L.projectType) })}
                  />
                  <datalist id="project-type-suggestions">
                    {PROJECT_TYPE_SUGGESTIONS.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                </Field>
                <Field id="location" label="Location" hint="Optional. For example: Andheri, Mumbai" error={errors.location?.message}>
                  <input
                    type="text"
                    autoComplete="off"
                    className="input-field"
                    maxLength={L.location}
                    {...inputProps('location', true)}
                    {...register('location', { maxLength: maxLength('Location', L.location) })}
                  />
                </Field>
              </div>
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="Publishing">
              <div>
                <label className="flex cursor-pointer items-start gap-3 border border-sand p-4 has-[:checked]:border-ink has-[:checked]:bg-paper">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0 accent-ink"
                    aria-invalid={Boolean(errors.permissionConfirmed)}
                    aria-describedby={errors.permissionConfirmed ? 'permissionConfirmed-error' : undefined}
                    {...register('permissionConfirmed', {
                      validate: (v, form) => form.status !== 'published' || v || PERMISSION_MESSAGE,
                    })}
                  />
                  <span className="text-sm leading-relaxed text-ink">
                    This is a genuine review from a real client, and they agreed to it being shown on the website.
                    <span className="mt-1 block text-xs text-stone">Required before publishing. Never publish sample or invented reviews.</span>
                  </span>
                </label>
                {errors.permissionConfirmed && (
                  <p id="permissionConfirmed-error" className="mt-1.5 text-xs text-red-600">
                    {errors.permissionConfirmed.message}
                  </p>
                )}
              </div>

              <fieldset>
                <legend className="mb-3 text-xs tracking-[0.2em] text-stone uppercase">Status</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'draft', label: 'Draft', hint: 'Hidden from the website' },
                    { value: 'published', label: 'Published', hint: 'Shown on the homepage' },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer flex-col border border-sand px-3 py-3 has-[:checked]:border-ink has-[:checked]:bg-paper has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bronze"
                    >
                      <span className="flex items-center gap-2 text-sm font-medium text-ink">
                        <input type="radio" value={option.value} className="accent-ink" {...register('status')} />
                        {option.label}
                      </span>
                      <span className="mt-1 text-xs text-stone">{option.hint}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-ink" {...register('featured')} />
                <span className="text-sm text-ink">
                  Featured
                  <span className="mt-0.5 block text-xs text-stone">Featured testimonials are shown first and larger on the homepage.</span>
                </span>
              </label>

              <Field id="displayOrder" label="Display order" hint="Lower numbers appear first. 0 is the default." error={errors.displayOrder?.message}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={L.maxDisplayOrder}
                  step={1}
                  className="input-field sm:max-w-48"
                  {...inputProps('displayOrder', true)}
                  {...register('displayOrder', {
                    valueAsNumber: true,
                    validate: (v) => (Number.isInteger(v) && v >= 0 && v <= L.maxDisplayOrder) || `Enter a whole number from 0 to ${L.maxDisplayOrder}.`,
                  })}
                />
              </Field>
            </Panel>

            <Panel title="Preview">
              {previewReady ? (
                <>
                  <p className="-mt-2 text-xs text-stone">
                    How it will look on the homepage{values.status === 'published' ? '' : ' once published'}.
                  </p>
                  <div className="bg-paper p-3 sm:p-4">
                    <TestimonialCard
                      testimonial={{ ...values, rating }}
                      variant={values.featured ? 'featured' : 'standard'}
                      compact
                    />
                  </div>
                </>
              ) : (
                <p className="text-sm text-stone">Enter the customer name, review and rating to see a preview.</p>
              )}
            </Panel>
          </div>
        </fieldset>

        <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex flex-col gap-3 border-t border-sand bg-ivory/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:flex-row sm:items-center sm:px-8 lg:-mx-10 lg:px-10">
          {isEdit && (
            <button
              type="button"
              onClick={() => setConfirm('delete')}
              disabled={busy}
              className="order-3 flex min-h-11 items-center justify-center gap-2 px-3 text-xs tracking-[0.16em] text-red-700 uppercase hover:underline sm:order-none sm:mr-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete testimonial
            </button>
          )}
          <div className={`flex gap-3 ${isEdit ? '' : 'sm:ml-auto'}`}>
            <button type="button" onClick={cancel} disabled={busy} className="btn-outline min-h-11 flex-1 px-6 sm:flex-none">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary min-h-11 flex-1 px-6 sm:flex-none">
              <Save className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add testimonial'}
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard your changes?"
        confirmLabel="Discard changes"
        onConfirm={() => navigate('/admin/testimonials')}
        onCancel={() => setConfirm(null)}
      >
        You have unsaved changes. If you leave now, they will be lost.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'delete'}
        title={`Delete the testimonial from “${load.testimonial?.customerName ?? ''}”?`}
        confirmLabel="Delete testimonial"
        busy={deleting}
        onConfirm={deleteItem}
        onCancel={() => setConfirm(null)}
      >
        This permanently removes the testimonial. This cannot be undone.
        {load.testimonial?.status === 'published' && ' It will disappear from the website immediately.'}
      </ConfirmDialog>
    </>
  );
}
