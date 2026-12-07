import { ArrowLeft, Save, Star, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { checkImageFile, CoverImageField } from '../../components/admin/projects/ProjectImageFields.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import ResponsiveImage from '../../components/common/ResponsiveImage.jsx';
import Loader from '../../components/common/Loader.jsx';
import { SERVICE_CATEGORY_SUGGESTIONS, SERVICE_LIMITS as L } from '../../config/services.js';
import { DEFAULT_SERVICE_IMAGES } from '../../data/serviceImages.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { createAdminService, deleteAdminService, fetchAdminService, updateAdminService } from '../../services/adminServiceService.js';
import { getErrorMessage } from '../../services/api.js';

const FORM_FIELDS = ['title', 'slug', 'shortDescription', 'description', 'category', 'features', 'status', 'featured', 'displayOrder'];
// New services are drafts and not featured.
const EMPTY_VALUES = {
  title: '',
  slug: '',
  shortDescription: '',
  description: '',
  category: '',
  features: '',
  status: 'draft',
  featured: false,
  displayOrder: 0,
};
const ALT_INPUT_ID = 'service-alt';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const toFormValues = (s) => ({
  title: s.title,
  slug: s.slug,
  shortDescription: s.shortDescription,
  description: s.description ?? '',
  category: s.category ?? '',
  features: (s.features ?? []).join('\n'),
  status: s.status,
  featured: Boolean(s.featured),
  displayOrder: s.displayOrder ?? 0,
});

/** One feature per line; blank lines ignored. */
const toFeatureList = (text) =>
  String(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

const maxLength = (label, max) => ({ value: max, message: `${label} must be at most ${max} characters.` });

function Field({ id, label, hint, error, required, children }) {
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

/** /admin/services/new and /admin/services/:id/edit */
export default function AdminServiceFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  usePageMeta({ title: `${isEdit ? 'Edit service' : 'Add service'} | Admin`, noIndex: true });

  const [load, setLoad] = useState({ status: isEdit ? 'loading' : 'ready', service: null, error: '' });
  // { kind: 'existing', url, alt } | { kind: 'new', file, previewUrl, alt } | null
  const [image, setImage] = useState(null);
  const [imageDirty, setImageDirty] = useState(false);
  const [imageError, setImageError] = useState('');
  const [altError, setAltError] = useState('');
  const [formError, setFormError] = useState('');
  const [progress, setProgress] = useState(null);
  const [confirm, setConfirm] = useState(null); // 'discard' | 'delete'
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(false);
  const objectUrl = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ defaultValues: EMPTY_VALUES });
  const featureCount = toFeatureList(watch('features')).length;

  // Fields are disabled while saving and cannot take focus, so the field to
  // focus after a failed save is focused once the form is enabled again.
  const [focusTarget, setFocusTarget] = useState(null);
  useEffect(() => {
    if (isSubmitting || !focusTarget) return;
    if (FORM_FIELDS.includes(focusTarget)) setFocus(focusTarget);
    else document.getElementById(focusTarget)?.focus();
    setFocusTarget(null);
  }, [isSubmitting, focusTarget, setFocus]);

  const dirty = isDirty || imageDirty;

  // Warn before closing the tab or reloading with unsaved changes.
  useEffect(() => {
    if (!dirty || saved) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saved]);

  // Release the preview URL when leaving the page.
  useEffect(() => () => objectUrl.current && URL.revokeObjectURL(objectUrl.current), []);

  const fetchItem = useCallback(async () => {
    setLoad({ status: 'loading', service: null, error: '' });
    try {
      const service = await fetchAdminService(id);
      reset(toFormValues(service));
      setImage(service.coverImage ? { kind: 'existing', url: service.coverImage.secureUrl, alt: service.coverImage.alt ?? '' } : null);
      setImageDirty(false);
      setLoad({ status: 'ready', service, error: '' });
    } catch (error) {
      setLoad({ status: error?.response?.status === 404 ? 'not-found' : 'error', service: null, error: getErrorMessage(error) });
    }
  }, [id, reset]);

  useEffect(() => {
    if (isEdit) fetchItem();
  }, [isEdit, fetchItem]);

  const selectImage = (file) => {
    const problem = checkImageFile(file);
    if (problem) return setImageError(problem);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(file);
    setImage((current) => ({ kind: 'new', file, previewUrl: objectUrl.current, alt: current?.alt ?? '' }));
    setImageError('');
    setImageDirty(true);
    return undefined;
  };

  const removeImage = () => {
    setImage(null);
    setImageError('');
    setAltError('');
    setImageDirty(true);
  };

  const setAlt = (alt) => {
    setImage((current) => (current ? { ...current, alt } : current));
    setAltError('');
    setImageDirty(true);
  };

  const applyServerErrors = (error) => {
    const details = error?.response?.data?.details ?? {};
    const general = [];
    let firstField = null;
    Object.entries(details).forEach(([key, message]) => {
      const field = key.split('.')[0];
      if (FORM_FIELDS.includes(field)) {
        setError(field, { type: 'server', message });
        firstField ??= field;
      } else if (field === 'coverImageAlt') setAltError(message);
      else if (field === 'image' || field === 'files') setImageError(message);
      else general.push(message);
    });
    setFormError([getErrorMessage(error, 'The service could not be saved.'), ...general].join(' '));
    if (firstField) setFocusTarget(firstField);
    else if (details.coverImageAlt) setFocusTarget(ALT_INPUT_ID);
  };

  const onSubmit = async (values) => {
    setFormError('');
    const data = {
      title: values.title,
      shortDescription: values.shortDescription,
      description: values.description,
      category: values.category,
      features: toFeatureList(values.features),
      status: values.status,
      featured: Boolean(values.featured),
      displayOrder: Number(values.displayOrder) || 0,
      coverImageAlt: image?.alt ?? '',
    };
    const slug = values.slug.trim().toLowerCase();
    if (slug) data.slug = slug;
    if (isEdit && !image && load.service?.coverImage) data.removeCoverImage = true;

    const formData = new FormData();
    formData.append('data', JSON.stringify(data));
    const uploading = image?.kind === 'new';
    if (uploading) formData.append('image', image.file);

    setProgress(uploading ? 0 : null);
    try {
      const result = isEdit
        ? await updateAdminService(id, formData, uploading ? setProgress : undefined)
        : await createAdminService(formData, uploading ? setProgress : undefined);
      const s = result.data.service;
      setSaved(true);
      const verb = isEdit ? 'saved' : 'added';
      const message = `“${s.title}” was ${verb}${s.status === 'published' ? ' and is live on the website' : ' as a draft'}.`;
      navigate('/admin/services', {
        state: { flash: result.warnings?.length ? { type: 'warning', message: `${message} ${result.warnings.join(' ')}` } : { type: 'success', message } },
      });
    } catch (error) {
      applyServerErrors(error);
    } finally {
      setProgress(null);
    }
  };

  const busy = isSubmitting || deleting;
  const cancel = () => (dirty ? setConfirm('discard') : navigate('/admin/services'));

  const deleteItem = async () => {
    setDeleting(true);
    try {
      const result = await deleteAdminService(id);
      setSaved(true);
      const message = `“${load.service.title}” was deleted.`;
      navigate('/admin/services', {
        state: { flash: result.warnings?.length ? { type: 'warning', message: `${message} ${result.warnings.join(' ')}` } : { type: 'success', message } },
      });
    } catch (error) {
      setConfirm(null);
      setFormError(getErrorMessage(error));
      setDeleting(false);
    }
  };

  if (load.status === 'loading') return <Loader className="py-24" label="Loading service" />;
  if (load.status === 'not-found' || load.status === 'error') {
    return (
      <ErrorFallback
        title={load.status === 'not-found' ? 'Service not found' : 'Service could not be loaded'}
        message={load.status === 'not-found' ? 'It may have been deleted.' : load.error}
        onRetry={load.status === 'error' ? fetchItem : undefined}
        className="border border-sand bg-white"
      />
    );
  }

  const describedBy = (name, hint) => (errors[name] ? `${name}-error` : hint ? `${name}-hint` : undefined);
  const inputProps = (name, hint) => ({ id: name, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': describedBy(name, hint) });

  return (
    <>
      <Link to="/admin/services" className="inline-flex min-h-11 items-center gap-2 text-xs tracking-[0.18em] text-stone uppercase hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All services
      </Link>
      <div className="mt-2">
        <AdminPageHeader
          eyebrow="Services"
          title={isEdit ? 'Edit service' : 'Add service'}
          description={isEdit ? load.service.title : 'Describe the service, then save it as a draft or publish it.'}
        />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8">
        {formError && (
          <AdminNotice type="error" className="mb-6" onDismiss={() => setFormError('')}>
            {formError}
          </AdminNotice>
        )}

        <fieldset disabled={busy} className="grid gap-6 xl:grid-cols-[1fr_400px]">
          <div className="space-y-6">
            <Panel title="Details">
              <Field id="title" label="Title" required error={errors.title?.message}>
                <input
                  type="text"
                  className="input-field"
                  maxLength={L.title}
                  {...inputProps('title')}
                  {...register('title', {
                    validate: (v) => v.trim().length > 0 || 'Title is required.',
                    maxLength: maxLength('Title', L.title),
                  })}
                />
              </Field>
              <Field
                id="slug"
                label="Slug"
                hint={
                  isEdit
                    ? 'Used in links such as /services#modular-kitchens and to pre-select the service on the contact form. Changing it breaks links that use the old slug.'
                    : 'Optional. Leave empty to create it from the title, e.g. “Modular Kitchens” → modular-kitchens.'
                }
                error={errors.slug?.message}
              >
                <input
                  type="text"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="input-field"
                  maxLength={L.slug}
                  {...inputProps('slug', true)}
                  {...register('slug', {
                    validate: (v) => {
                      const slug = v.trim().toLowerCase();
                      if (!slug) return isEdit ? 'Slug is required.' : true;
                      return SLUG_PATTERN.test(slug) || 'Use lowercase letters, numbers and single hyphens only.';
                    },
                  })}
                />
              </Field>
              <Field
                id="shortDescription"
                label="Short description"
                required
                hint={`One sentence, shown in the homepage list. Up to ${L.shortDescription} characters.`}
                error={errors.shortDescription?.message}
              >
                <textarea
                  rows={2}
                  className="input-field"
                  maxLength={L.shortDescription}
                  {...inputProps('shortDescription', true)}
                  {...register('shortDescription', {
                    validate: (v) => v.trim().length > 0 || 'Short description is required.',
                    maxLength: maxLength('Short description', L.shortDescription),
                  })}
                />
              </Field>
              <Field
                id="description"
                label="Detailed description"
                hint={`Optional. Shown on the Services page; a blank line starts a new paragraph. Up to ${L.description} characters.`}
                error={errors.description?.message}
              >
                <textarea
                  rows={6}
                  className="input-field"
                  maxLength={L.description}
                  {...inputProps('description', true)}
                  {...register('description', { maxLength: maxLength('Description', L.description) })}
                />
              </Field>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field id="category" label="Category" hint="Optional. The small label above the title, e.g. Residential." error={errors.category?.message}>
                  <input
                    type="text"
                    list="service-category-suggestions"
                    autoComplete="off"
                    className="input-field"
                    maxLength={L.category}
                    {...inputProps('category', true)}
                    {...register('category', { maxLength: maxLength('Category', L.category) })}
                  />
                  <datalist id="service-category-suggestions">
                    {SERVICE_CATEGORY_SUGGESTIONS.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                </Field>
              </div>
              <Field
                id="features"
                label="Scope of work"
                hint={`Optional. One item per line (up to ${L.maxFeatures}, ${L.feature} characters each). ${featureCount} listed.`}
                error={errors.features?.message}
              >
                <textarea
                  rows={5}
                  className="input-field"
                  {...inputProps('features', true)}
                  {...register('features', {
                    validate: (v) => {
                      const list = toFeatureList(v);
                      if (list.length > L.maxFeatures) return `List at most ${L.maxFeatures} items.`;
                      return list.every((item) => item.length <= L.feature) || `Each item must be at most ${L.feature} characters.`;
                    },
                  })}
                />
              </Field>
            </Panel>

            <Panel title="Publishing">
              <fieldset>
                <legend className="mb-3 text-xs tracking-[0.2em] text-stone uppercase">Status</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'draft', label: 'Draft', hint: 'Hidden from the website' },
                    { value: 'published', label: 'Published', hint: 'Shown on the website' },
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
                  <span className="inline-flex items-center gap-1.5">
                    Featured <Star className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  </span>
                  <span className="mt-0.5 block text-xs text-stone">
                    If any services are featured, the homepage lists only the featured ones. Otherwise it lists all published services.
                  </span>
                </span>
              </label>
              <Field id="displayOrder" label="Display order" hint="Lower numbers appear first; equal numbers are sorted by title." error={errors.displayOrder?.message}>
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
          </div>

          <div className="space-y-6">
            <Panel title="Cover image">
              <p className="-mt-2 text-xs text-stone">
                Optional. JPEG, PNG or WebP up to 5 MB. Nothing is uploaded until you save.
              </p>
              {!image && DEFAULT_SERVICE_IMAGES[load.service?.slug] ? (
                <div className="flex items-center gap-4 border border-sand bg-paper p-3">
                  <ResponsiveImage image={DEFAULT_SERVICE_IMAGES[load.service.slug]} ratio={4 / 3} widths={[160, 320]} sizes="96px" className="w-24 shrink-0" />
                  <p className="text-xs text-stone">
                    No photo uploaded. The website shows this <strong className="font-medium text-ink">default photo</strong> until you upload your own.
                  </p>
                </div>
              ) : (
                !image && <p className="text-xs text-stone">Without a photo, the website shows a plain panel with the service name.</p>
              )}
              <CoverImageField
                value={image}
                onSelect={selectImage}
                onRemove={removeImage}
                onAltChange={setAlt}
                error={imageError}
                disabled={busy}
                chooseLabel="Choose image"
                altLabel="Alt text"
                altId={ALT_INPUT_ID}
                altError={altError}
                altHint="Describe what the photo shows, for visitors using screen readers. If left empty, the service title is used."
              />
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
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete service
            </button>
          )}
          {progress !== null && (
            <div className="flex flex-1 items-center gap-3 sm:justify-end" role="status" aria-live="polite">
              <div className="h-1.5 w-full max-w-48 overflow-hidden bg-sand" aria-hidden="true">
                <div className="h-full bg-bronze transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-xs whitespace-nowrap text-stone">{progress < 100 ? `Uploading ${progress}%` : 'Processing image…'}</span>
            </div>
          )}
          <div className={`flex gap-3 ${isEdit ? '' : 'sm:ml-auto'}`}>
            <button type="button" onClick={cancel} disabled={busy} className="btn-outline min-h-11 flex-1 px-6 sm:flex-none">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary min-h-11 flex-1 px-6 sm:flex-none">
              <Save className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add service'}
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard your changes?"
        confirmLabel="Discard changes"
        onConfirm={() => navigate('/admin/services')}
        onCancel={() => setConfirm(null)}
      >
        You have unsaved changes. If you leave now, they will be lost. A new image you chose has not been uploaded.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'delete'}
        title={`Delete “${load.service?.title ?? ''}”?`}
        confirmLabel="Delete service"
        busy={deleting}
        onConfirm={deleteItem}
        onCancel={() => setConfirm(null)}
      >
        This permanently removes the service{load.service?.coverImage ? ' and its photo from image storage' : ''}. This cannot be undone.
        {load.service?.status === 'published' && ' It will disappear from the website immediately.'}
      </ConfirmDialog>
    </>
  );
}
