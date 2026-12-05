import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { checkImageFile, CoverImageField } from '../../components/admin/projects/ProjectImageFields.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import { GALLERY_CATEGORY_OPTIONS } from '../../config/galleryCategories.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import {
  createAdminGalleryItem,
  deleteAdminGalleryItem,
  fetchAdminGalleryItem,
  updateAdminGalleryItem,
} from '../../services/adminGalleryService.js';
import { getErrorMessage } from '../../services/api.js';

const FORM_FIELDS = ['title', 'description', 'category', 'location', 'status', 'displayOrder'];
const EMPTY_VALUES = { title: '', description: '', category: '', location: '', status: 'draft', displayOrder: 0 };
const ALT_INPUT_ID = 'gallery-alt';

const toFormValues = (item) => ({
  title: item.title,
  description: item.description ?? '',
  category: item.category,
  location: item.location ?? '',
  status: item.status,
  displayOrder: item.displayOrder ?? 0,
});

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

/** /admin/gallery/new and /admin/gallery/:id/edit */
export default function AdminGalleryFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  usePageMeta({ title: `${isEdit ? 'Edit gallery image' : 'Add gallery image'} | Admin`, noIndex: true });

  const [load, setLoad] = useState({ status: isEdit ? 'loading' : 'ready', item: null, error: '' });
  // { kind: 'existing', url, alt } | { kind: 'new', file, previewUrl, alt } | null
  const [image, setImage] = useState(null);
  const [imageDirty, setImageDirty] = useState(false);
  const [imageError, setImageError] = useState('');
  const [altError, setAltError] = useState('');
  const [formError, setFormError] = useState('');
  const [progress, setProgress] = useState(null);
  const [confirm, setConfirm] = useState(null); // 'discard' | 'delete'
  const [deleting, setDeleting] = useState(false);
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
  const status = watch('status');

  // Fields are disabled while saving, and a disabled field cannot take focus,
  // so the field to focus after a failed save is remembered and focused once
  // the form is enabled again.
  const [focusTarget, setFocusTarget] = useState(null);
  useEffect(() => {
    if (isSubmitting || !focusTarget) return;
    if (FORM_FIELDS.includes(focusTarget)) setFocus(focusTarget);
    else document.getElementById(focusTarget)?.focus();
    setFocusTarget(null);
  }, [isSubmitting, focusTarget, setFocus]);

  // Release the preview URL when leaving the page.
  useEffect(() => () => objectUrl.current && URL.revokeObjectURL(objectUrl.current), []);

  const fetchItem = useCallback(async () => {
    setLoad({ status: 'loading', item: null, error: '' });
    try {
      const item = await fetchAdminGalleryItem(id);
      reset(toFormValues(item));
      setImage({ kind: 'existing', url: item.image.secureUrl, alt: item.alt ?? '' });
      setImageDirty(false);
      setLoad({ status: 'ready', item, error: '' });
    } catch (error) {
      setLoad({ status: error?.response?.status === 404 ? 'not-found' : 'error', item: null, error: getErrorMessage(error) });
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
      } else if (field === 'alt') setAltError(message);
      else if (field === 'image' || field === 'files') setImageError(message);
      else general.push(message);
    });
    setFormError([getErrorMessage(error, 'The gallery image could not be saved.'), ...general].join(' '));
    if (firstField) setFocusTarget(firstField);
    else if (details.alt) setFocusTarget(ALT_INPUT_ID);
  };

  const onSubmit = async (values) => {
    setFormError('');
    if (!image) {
      setImageError('Choose an image to upload.');
      setFormError('Choose an image before saving.');
      return;
    }
    if (values.status === 'published' && !image.alt.trim()) {
      setAltError('Add alt text before publishing this image.');
      setFormError('Describe the image (alt text) before publishing, or save it as a draft.');
      setFocusTarget(ALT_INPUT_ID);
      return;
    }

    const data = {
      title: values.title,
      description: values.description,
      category: values.category,
      location: values.location,
      alt: image.alt,
      status: values.status,
      displayOrder: Number(values.displayOrder) || 0,
    };
    const formData = new FormData();
    formData.append('data', JSON.stringify(data));
    const uploading = image.kind === 'new';
    if (uploading) formData.append('image', image.file);

    setProgress(uploading ? 0 : null);
    try {
      const result = isEdit
        ? await updateAdminGalleryItem(id, formData, uploading ? setProgress : undefined)
        : await createAdminGalleryItem(formData, uploading ? setProgress : undefined);
      const saved = result.data.item;
      const verb = isEdit ? 'saved' : 'added';
      const message = `“${saved.title}” was ${verb}${saved.status === 'published' ? ' and is live in the website gallery' : ' as a draft'}.`;
      navigate('/admin/gallery', {
        state: { flash: result.warnings?.length ? { type: 'warning', message: `${message} ${result.warnings.join(' ')}` } : { type: 'success', message } },
      });
    } catch (error) {
      applyServerErrors(error);
    } finally {
      setProgress(null);
    }
  };

  const dirty = isDirty || imageDirty;
  const busy = isSubmitting || deleting;
  const cancel = () => (dirty ? setConfirm('discard') : navigate('/admin/gallery'));

  const deleteItem = async () => {
    setDeleting(true);
    try {
      const result = await deleteAdminGalleryItem(id);
      const message = `“${load.item.title}” was deleted.`;
      navigate('/admin/gallery', {
        state: { flash: result.warnings?.length ? { type: 'warning', message: `${message} ${result.warnings.join(' ')}` } : { type: 'success', message } },
      });
    } catch (error) {
      setConfirm(null);
      setFormError(getErrorMessage(error));
      setDeleting(false);
    }
  };

  if (load.status === 'loading') return <Loader className="py-24" label="Loading gallery image" />;
  if (load.status === 'not-found' || load.status === 'error') {
    return (
      <ErrorFallback
        title={load.status === 'not-found' ? 'Gallery image not found' : 'Gallery image could not be loaded'}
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
      <Link to="/admin/gallery" className="inline-flex min-h-11 items-center gap-2 text-xs tracking-[0.18em] text-stone uppercase hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All gallery images
      </Link>
      <div className="mt-2">
        <AdminPageHeader
          eyebrow="Gallery"
          title={isEdit ? 'Edit gallery image' : 'Add gallery image'}
          description={isEdit ? load.item.title : 'Upload a photo, describe it, then save it as a draft or publish it.'}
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
                  maxLength={120}
                  {...inputProps('title')}
                  {...register('title', {
                    validate: (v) => v.trim().length > 0 || 'Title is required.',
                    maxLength: { value: 120, message: 'Title must be at most 120 characters.' },
                  })}
                />
              </Field>
              <Field id="description" label="Description" hint="Optional. Shown under the photo in the full-screen viewer. Up to 1000 characters." error={errors.description?.message}>
                <textarea
                  rows={4}
                  className="input-field"
                  maxLength={1000}
                  {...inputProps('description', true)}
                  {...register('description', { maxLength: { value: 1000, message: 'Description must be at most 1000 characters.' } })}
                />
              </Field>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field id="category" label="Category" required error={errors.category?.message}>
                  <select className="input-field" {...inputProps('category')} {...register('category', { required: 'Choose a category.' })}>
                    <option value="">Choose a category</option>
                    {GALLERY_CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="location" label="Location" hint="Optional. For example: Bandra, Mumbai" error={errors.location?.message}>
                  <input
                    type="text"
                    className="input-field"
                    maxLength={120}
                    {...inputProps('location', true)}
                    {...register('location', { maxLength: { value: 120, message: 'Location must be at most 120 characters.' } })}
                  />
                </Field>
              </div>
            </Panel>

            <Panel title="Publishing">
              <fieldset>
                <legend className="mb-3 text-xs tracking-[0.2em] text-stone uppercase">Status</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'draft', label: 'Draft', hint: 'Hidden from the website' },
                    { value: 'published', label: 'Published', hint: 'Visible in the website gallery' },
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
              <Field id="displayOrder" label="Display order" hint="Lower numbers appear first. 0 is the default." error={errors.displayOrder?.message}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={9999}
                  step={1}
                  className="input-field sm:max-w-48"
                  {...inputProps('displayOrder', true)}
                  {...register('displayOrder', {
                    valueAsNumber: true,
                    validate: (v) => (Number.isInteger(v) && v >= 0 && v <= 9999) || 'Enter a whole number from 0 to 9999.',
                  })}
                />
              </Field>
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="Image">
              <p className="-mt-2 text-xs text-stone">
                Required. JPEG, PNG or WebP up to 5 MB. Nothing is uploaded until you save.
              </p>
              <CoverImageField
                value={image}
                onSelect={selectImage}
                onAltChange={setAlt}
                error={imageError}
                disabled={busy}
                chooseLabel="Choose image"
                altLabel={status === 'published' ? 'Alt text (required to publish)' : 'Alt text'}
                altId={ALT_INPUT_ID}
                altError={altError}
                altHint="Describe what the photo shows, for visitors using screen readers."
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
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete image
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
              {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add image'}
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard your changes?"
        confirmLabel="Discard changes"
        onConfirm={() => navigate('/admin/gallery')}
        onCancel={() => setConfirm(null)}
      >
        You have unsaved changes. If you leave now, they will be lost. A new image you chose has not been uploaded.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'delete'}
        title={`Delete “${load.item?.title ?? ''}”?`}
        confirmLabel="Delete image"
        busy={deleting}
        onConfirm={deleteItem}
        onCancel={() => setConfirm(null)}
      >
        This permanently removes the gallery item and its image from image storage. This cannot be undone.
      </ConfirmDialog>
    </>
  );
}
