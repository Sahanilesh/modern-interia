import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminNotice from '../../components/admin/AdminNotice.jsx';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { checkImageFile, CoverImageField, ProjectImagesField } from '../../components/admin/projects/ProjectImageFields.jsx';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import { PROJECT_CATEGORY_OPTIONS, PROJECT_IMAGE_LIMITS } from '../../config/projectCategories.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import {
  createAdminProject,
  deleteAdminProject,
  fetchAdminProject,
  updateAdminProject,
} from '../../services/adminProjectService.js';
import { getErrorMessage } from '../../services/api.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FORM_FIELDS = ['title', 'slug', 'shortDescription', 'description', 'category', 'location', 'status', 'featured', 'displayOrder'];
const EMPTY_VALUES = {
  title: '',
  slug: '',
  shortDescription: '',
  description: '',
  category: '',
  location: '',
  status: 'draft',
  featured: false,
  displayOrder: 0,
};

let keySeed = 0;
const nextKey = () => {
  keySeed += 1;
  return `img-${keySeed}`;
};

const toFormValues = (project) => ({
  title: project.title,
  slug: project.slug,
  shortDescription: project.shortDescription,
  description: project.description ?? '',
  category: project.category,
  location: project.location ?? '',
  status: project.status,
  featured: project.featured,
  displayOrder: project.displayOrder ?? 0,
});
const existingImage = (image) => ({ key: nextKey(), kind: 'existing', publicId: image.publicId, url: image.secureUrl, alt: image.alt ?? '' });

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

/** /admin/projects/new and /admin/projects/:id/edit */
export default function AdminProjectFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  usePageMeta({ title: `${isEdit ? 'Edit project' : 'New project'} | Admin`, noIndex: true });

  const [load, setLoad] = useState({ status: isEdit ? 'loading' : 'ready', project: null, error: '' });
  const [cover, setCover] = useState(null);
  const [images, setImages] = useState([]);
  const [imagesDirty, setImagesDirty] = useState(false);
  const [imageErrors, setImageErrors] = useState({ cover: '', images: '' });
  const [formError, setFormError] = useState('');
  const [progress, setProgress] = useState(null);
  const [confirm, setConfirm] = useState(null); // 'discard' | 'delete'
  const [deleting, setDeleting] = useState(false);
  const objectUrls = useRef(new Set());

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ defaultValues: EMPTY_VALUES });

  // Release preview URLs when leaving the page.
  useEffect(() => {
    const urls = objectUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const fetchProject = useCallback(async () => {
    setLoad({ status: 'loading', project: null, error: '' });
    try {
      const project = await fetchAdminProject(id);
      reset(toFormValues(project));
      setCover(project.coverImage ? existingImage(project.coverImage) : null);
      setImages(project.images.map(existingImage));
      setImagesDirty(false);
      setLoad({ status: 'ready', project, error: '' });
    } catch (error) {
      setLoad({ status: error?.response?.status === 404 ? 'not-found' : 'error', project: null, error: getErrorMessage(error) });
    }
  }, [id, reset]);

  useEffect(() => {
    if (isEdit) fetchProject();
  }, [isEdit, fetchProject]);

  /* ---------- image handlers ---------- */
  const newEntry = (file, alt = '') => {
    const previewUrl = URL.createObjectURL(file);
    objectUrls.current.add(previewUrl);
    return { key: nextKey(), kind: 'new', file, previewUrl, alt };
  };
  const release = (item) => {
    if (item?.kind === 'new') {
      URL.revokeObjectURL(item.previewUrl);
      objectUrls.current.delete(item.previewUrl);
    }
  };

  const selectCover = (file) => {
    const problem = checkImageFile(file);
    if (problem) return setImageErrors((e) => ({ ...e, cover: problem }));
    release(cover);
    setCover(newEntry(file, cover?.alt ?? ''));
    setImageErrors((e) => ({ ...e, cover: '' }));
    setImagesDirty(true);
    return undefined;
  };
  const removeCover = () => {
    release(cover);
    setCover(null);
    setImagesDirty(true);
  };

  const addImages = (files) => {
    const problems = [];
    const accepted = [];
    let newCount = images.filter((i) => i.kind === 'new').length;
    let total = images.length;
    for (const file of files) {
      const problem = checkImageFile(file);
      if (problem) problems.push(problem);
      else if (total >= PROJECT_IMAGE_LIMITS.maxImages) problems.push(`A project can have at most ${PROJECT_IMAGE_LIMITS.maxImages} images.`);
      else if (newCount >= PROJECT_IMAGE_LIMITS.maxUploadsPerSave)
        problems.push(`Add at most ${PROJECT_IMAGE_LIMITS.maxUploadsPerSave} new images per save. Save, then add more.`);
      else {
        accepted.push(newEntry(file));
        newCount += 1;
        total += 1;
      }
    }
    if (accepted.length) {
      setImages((current) => [...current, ...accepted]);
      setImagesDirty(true);
    }
    setImageErrors((e) => ({ ...e, images: [...new Set(problems)].join(' ') }));
  };
  const removeImage = (key) => {
    release(images.find((i) => i.key === key));
    setImages((current) => current.filter((i) => i.key !== key));
    setImagesDirty(true);
  };
  const moveImage = (key, direction) => {
    setImages((current) => {
      const index = current.findIndex((i) => i.key === key);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setImagesDirty(true);
  };
  const setImageAlt = (key, alt) => {
    setImages((current) => current.map((i) => (i.key === key ? { ...i, alt } : i)));
    setImagesDirty(true);
  };

  /* ---------- submit ---------- */
  const applyServerErrors = (error) => {
    const details = error?.response?.data?.details ?? {};
    const general = [];
    const nextImageErrors = { cover: '', images: '' };
    let firstField = null;
    Object.entries(details).forEach(([key, message]) => {
      const field = key.split('.')[0];
      if (FORM_FIELDS.includes(field)) {
        setError(field, { type: 'server', message });
        firstField ??= field;
      } else if (field === 'coverImage') nextImageErrors.cover = message;
      else if (field === 'images' || field === 'files') nextImageErrors.images = message;
      else general.push(message);
    });
    setImageErrors(nextImageErrors);
    setFormError([getErrorMessage(error, 'The project could not be saved.'), ...general].join(' '));
    if (firstField) setFocus(firstField);
  };

  const onSubmit = async (values) => {
    setFormError('');
    if (values.status === 'published' && !cover) {
      setImageErrors((e) => ({ ...e, cover: 'Add a cover image before publishing this project.' }));
      setFormError('Add a cover image before publishing, or save as a draft.');
      return;
    }

    const files = [];
    const data = {
      title: values.title,
      shortDescription: values.shortDescription,
      description: values.description,
      category: values.category,
      location: values.location,
      status: values.status,
      featured: values.featured,
      displayOrder: Number(values.displayOrder) || 0,
    };
    const slug = values.slug.trim();
    if (slug && (!isEdit || slug !== load.project.slug)) data.slug = slug;

    const formData = new FormData();
    data.coverImage = cover
      ? cover.kind === 'existing'
        ? { source: 'existing', publicId: cover.publicId, alt: cover.alt }
        : { source: 'upload', alt: cover.alt }
      : null;
    if (cover?.kind === 'new') formData.append('coverImage', cover.file);

    data.images = images.map((item) => {
      if (item.kind === 'existing') return { source: 'existing', publicId: item.publicId, alt: item.alt };
      files.push(item.file);
      return { source: 'upload', fileIndex: files.length - 1, alt: item.alt };
    });
    formData.append('data', JSON.stringify(data));
    files.forEach((file) => formData.append('images', file));

    const hasUploads = Boolean(cover?.kind === 'new' || files.length);
    setProgress(hasUploads ? 0 : null);
    try {
      const result = isEdit
        ? await updateAdminProject(id, formData, hasUploads ? setProgress : undefined)
        : await createAdminProject(formData, hasUploads ? setProgress : undefined);
      const saved = result.data.project;
      const verb = isEdit ? 'saved' : 'created';
      const message = `“${saved.title}” was ${verb}${saved.status === 'published' ? ' and is live on the website' : ' as a draft'}.`;
      navigate('/admin/projects', {
        state: {
          flash: result.warnings?.length ? { type: 'warning', message: `${message} ${result.warnings.join(' ')}` } : { type: 'success', message },
        },
      });
    } catch (error) {
      applyServerErrors(error);
    } finally {
      setProgress(null);
    }
  };

  const dirty = isDirty || imagesDirty;
  const busy = isSubmitting || deleting;
  const cancel = () => (dirty ? setConfirm('discard') : navigate('/admin/projects'));

  const deleteProject = async () => {
    setDeleting(true);
    try {
      const result = await deleteAdminProject(id);
      const message = `“${load.project.title}” was deleted.`;
      navigate('/admin/projects', {
        state: { flash: result.warnings?.length ? { type: 'warning', message: `${message} ${result.warnings.join(' ')}` } : { type: 'success', message } },
      });
    } catch (error) {
      setConfirm(null);
      setFormError(getErrorMessage(error));
      setDeleting(false);
    }
  };

  /* ---------- render ---------- */
  if (load.status === 'loading') return <Loader className="py-24" label="Loading project" />;
  if (load.status === 'not-found' || load.status === 'error') {
    return (
      <ErrorFallback
        title={load.status === 'not-found' ? 'Project not found' : 'Project could not be loaded'}
        message={load.status === 'not-found' ? 'It may have been deleted.' : load.error}
        onRetry={load.status === 'error' ? fetchProject : undefined}
        className="border border-sand bg-white"
      />
    );
  }

  const describedBy = (name, hint) => (errors[name] ? `${name}-error` : hint ? `${name}-hint` : undefined);
  const inputProps = (name, hint) => ({ id: name, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': describedBy(name, hint) });

  return (
    <>
      <Link to="/admin/projects" className="inline-flex min-h-11 items-center gap-2 text-xs tracking-[0.18em] text-stone uppercase hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All projects
      </Link>
      <div className="mt-2">
        <AdminPageHeader
          eyebrow="Projects"
          title={isEdit ? 'Edit project' : 'New project'}
          description={isEdit ? load.project.title : 'Fill in the details, add photos, then save as a draft or publish.'}
        />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8">
        {formError && (
          <AdminNotice type="error" className="mb-6" onDismiss={() => setFormError('')}>
            {formError}
          </AdminNotice>
        )}

        <fieldset disabled={busy} className="grid gap-6 xl:grid-cols-[1fr_360px]">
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
              <Field
                id="shortDescription"
                label="Short description"
                required
                hint="Shown on project cards and in search results. Up to 300 characters."
                error={errors.shortDescription?.message}
              >
                <textarea
                  rows={3}
                  className="input-field"
                  maxLength={300}
                  {...inputProps('shortDescription', true)}
                  {...register('shortDescription', {
                    validate: (v) => v.trim().length > 0 || 'Short description is required.',
                    maxLength: { value: 300, message: 'Short description must be at most 300 characters.' },
                  })}
                />
              </Field>
              <Field id="description" label="Full description" hint="Shown on the project page. Leave a blank line between paragraphs." error={errors.description?.message}>
                <textarea
                  rows={8}
                  className="input-field"
                  maxLength={5000}
                  {...inputProps('description', true)}
                  {...register('description', { maxLength: { value: 5000, message: 'Description must be at most 5000 characters.' } })}
                />
              </Field>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field id="category" label="Category" required error={errors.category?.message}>
                  <select className="input-field" {...inputProps('category')} {...register('category', { required: 'Choose a category.' })}>
                    <option value="">Choose a category</option>
                    {PROJECT_CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="location" label="Location" hint="For example: Bandra, Mumbai" error={errors.location?.message}>
                  <input
                    type="text"
                    className="input-field"
                    maxLength={120}
                    {...inputProps('location', true)}
                    {...register('location', { maxLength: { value: 120, message: 'Location must be at most 120 characters.' } })}
                  />
                </Field>
              </div>
              <Field
                id="slug"
                label="URL slug"
                hint={isEdit ? 'Changing it changes the project’s web address.' : 'Optional. Generated from the title if left empty.'}
                error={errors.slug?.message}
              >
                <div className="flex items-stretch">
                  <span className="hidden items-center border border-r-0 border-sand bg-paper px-3 text-sm text-stone sm:flex">/projects/</span>
                  <input
                    type="text"
                    className="input-field"
                    maxLength={100}
                    autoCapitalize="none"
                    spellCheck={false}
                    {...inputProps('slug', true)}
                    {...register('slug', {
                      validate: (v) => !v.trim() || SLUG_PATTERN.test(v.trim()) || 'Use lowercase letters, numbers and single hyphens only.',
                    })}
                  />
                </div>
              </Field>
            </Panel>

            <Panel title="Project images">
              <ProjectImagesField
                items={images}
                onAdd={addImages}
                onRemove={removeImage}
                onMove={moveImage}
                onAltChange={setImageAlt}
                error={imageErrors.images}
                disabled={busy}
              />
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="Publishing">
              <fieldset>
                <legend className="mb-3 text-xs tracking-[0.2em] text-stone uppercase">Status</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'draft', label: 'Draft', hint: 'Hidden from the website' },
                    { value: 'published', label: 'Published', hint: 'Visible on the website' },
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
                <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" {...register('featured')} />
                <span>
                  <span className="block text-sm font-medium text-ink">Featured project</span>
                  <span className="block text-xs text-stone">Featured published projects appear on the homepage (up to 4).</span>
                </span>
              </label>
              <Field id="displayOrder" label="Display order" hint="Lower numbers appear first. 0 is the default." error={errors.displayOrder?.message}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={9999}
                  step={1}
                  className="input-field"
                  {...inputProps('displayOrder', true)}
                  {...register('displayOrder', {
                    valueAsNumber: true,
                    validate: (v) => (Number.isInteger(v) && v >= 0 && v <= 9999) || 'Enter a whole number from 0 to 9999.',
                  })}
                />
              </Field>
            </Panel>

            <Panel title="Cover image">
              <p className="-mt-2 text-xs text-stone">Used on project cards and at the top of the project page. Required to publish.</p>
              <CoverImageField
                value={cover}
                onSelect={selectCover}
                onRemove={removeCover}
                onAltChange={(alt) => {
                  setCover((current) => (current ? { ...current, alt } : current));
                  setImagesDirty(true);
                }}
                error={imageErrors.cover}
                disabled={busy}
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
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete project
            </button>
          )}
          {progress !== null && (
            <div className="flex flex-1 items-center gap-3 sm:justify-end" role="status" aria-live="polite">
              <div className="h-1.5 w-full max-w-48 overflow-hidden bg-sand" aria-hidden="true">
                <div className="h-full bg-bronze transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-xs whitespace-nowrap text-stone">{progress < 100 ? `Uploading ${progress}%` : 'Processing images…'}</span>
            </div>
          )}
          <div className={`flex gap-3 ${isEdit ? '' : 'sm:ml-auto'}`}>
            <button type="button" onClick={cancel} disabled={busy} className="btn-outline min-h-11 flex-1 px-6 sm:flex-none">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary min-h-11 flex-1 px-6 sm:flex-none">
              <Save className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard your changes?"
        confirmLabel="Discard changes"
        onConfirm={() => navigate('/admin/projects')}
        onCancel={() => setConfirm(null)}
      >
        You have unsaved changes. If you leave now, they will be lost. Images you added have not been uploaded.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'delete'}
        title={`Delete “${load.project?.title ?? ''}”?`}
        confirmLabel="Delete project"
        busy={deleting}
        onConfirm={deleteProject}
        onCancel={() => setConfirm(null)}
      >
        This permanently removes the project and its saved images from image storage. This cannot be undone.
      </ConfirmDialog>
    </>
  );
}
