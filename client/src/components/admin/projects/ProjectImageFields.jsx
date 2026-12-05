import { ArrowLeft, ArrowRight, ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { useId, useRef } from 'react';
import { PROJECT_IMAGE_LIMITS } from '../../../config/projectCategories.js';
import { cloudinaryImage } from '../../../utils/images.js';
import ResponsiveImage from '../../common/ResponsiveImage.jsx';

const MAX_MB = PROJECT_IMAGE_LIMITS.maxFileBytes / (1024 * 1024);
const ACCEPT = PROJECT_IMAGE_LIMITS.acceptedTypes.join(',');

/** Browser-side check (the server checks again, including the real file content). */
export function checkImageFile(file) {
  if (!PROJECT_IMAGE_LIMITS.acceptedTypes.includes(file.type)) return `“${file.name}” is not a JPEG, PNG or WebP image.`;
  if (file.size > PROJECT_IMAGE_LIMITS.maxFileBytes) return `“${file.name}” is larger than ${MAX_MB} MB.`;
  return '';
}

/** Preview for an image entry: a local object URL for new files, Cloudinary for saved ones. */
function Preview({ item, alt }) {
  if (item.kind === 'new') {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-sand">
        <img src={item.previewUrl} alt={alt} className="h-full w-full object-cover" />
      </div>
    );
  }
  return <ResponsiveImage image={cloudinaryImage({ url: item.url, alt })} ratio={4 / 3} widths={[320, 640]} sizes="320px" className="w-full" />;
}

const smallButton =
  'flex min-h-10 items-center gap-2 border border-sand bg-white px-3 text-[0.68rem] tracking-[0.14em] text-ink uppercase transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40';

function AltInput({ id, value, onChange, label = 'Alt text', error, hint }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.65rem] tracking-[0.2em] text-stone uppercase">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={200}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Describe what the photo shows"
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className="input-field py-2"
      />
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

/**
 * Single image: choose, preview, replace, remove (if `onRemove` is given) and
 * describe (alt text). Used for project covers and gallery images.
 */
export function CoverImageField({
  value,
  onSelect,
  onRemove,
  onAltChange,
  error,
  disabled,
  chooseLabel = 'Choose cover image',
  altLabel = 'Cover alt text',
  altId,
  altError,
  altHint,
}) {
  const inputRef = useRef(null);
  const id = useId();
  const pick = () => inputRef.current?.click();
  const onFile = (event) => {
    const [file] = event.target.files ?? [];
    event.target.value = ''; // allow choosing the same file again
    if (file) onSelect(file);
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept={ACCEPT} onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
      {value ? (
        <div className="space-y-4">
          <div className="relative">
            <Preview item={value} alt={value.alt || 'Cover image preview'} />
            {value.kind === 'new' && (
              <span className="absolute top-3 left-3 bg-ink px-2 py-1 text-[0.6rem] tracking-[0.18em] text-ivory uppercase">Not saved yet</span>
            )}
          </div>
          <AltInput id={altId ?? `${id}-alt`} label={altLabel} value={value.alt} onChange={onAltChange} error={altError} hint={altHint} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={pick} disabled={disabled} className={smallButton}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Replace
            </button>
            {onRemove && (
              <button type="button" onClick={onRemove} disabled={disabled} className={`${smallButton} hover:border-red-700 hover:text-red-700`}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={pick}
          disabled={disabled}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 border border-dashed border-taupe bg-paper px-4 text-center transition-colors hover:border-bronze hover:bg-white"
        >
          <ImagePlus className="h-7 w-7 text-bronze" aria-hidden="true" />
          <span className="text-sm font-medium text-ink">{chooseLabel}</span>
          <span id={`${id}-hint`} className="text-xs text-stone">
            JPEG, PNG or WebP · up to {MAX_MB} MB
          </span>
        </button>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/** Additional images: add several, preview, describe, reorder and remove. */
export function ProjectImagesField({ items, onAdd, onRemove, onMove, onAltChange, error, disabled }) {
  const inputRef = useRef(null);
  const id = useId();
  const newCount = items.filter((item) => item.kind === 'new').length;
  const full = items.length >= PROJECT_IMAGE_LIMITS.maxImages;

  const onFiles = (event) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = '';
    if (files.length) onAdd(files);
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept={ACCEPT} multiple onChange={onFiles} className="sr-only" tabIndex={-1} aria-hidden="true" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone" id={`${id}-hint`}>
          {items.length} of {PROJECT_IMAGE_LIMITS.maxImages} images · up to {PROJECT_IMAGE_LIMITS.maxUploadsPerSave} new per save · JPEG, PNG or WebP up to {MAX_MB} MB each
        </p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || full || newCount >= PROJECT_IMAGE_LIMITS.maxUploadsPerSave}
          aria-describedby={`${id}-hint`}
          className={smallButton}
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" /> Add images
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="mt-5 border border-dashed border-taupe bg-paper px-4 py-10 text-center text-sm text-stone">
          No additional images yet. They appear in the project’s photo gallery.
        </p>
      ) : (
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <li key={item.key} className="flex flex-col gap-3 border border-sand bg-paper p-3">
              <div className="relative">
                <Preview item={item} alt={item.alt || `Project image ${index + 1}`} />
                <span className="absolute top-2 left-2 bg-ivory/95 px-2 py-0.5 text-[0.6rem] tracking-[0.16em] text-ink uppercase">
                  {index + 1}
                  {item.kind === 'new' ? ' · Not saved yet' : ''}
                </span>
              </div>
              <AltInput id={`${id}-alt-${item.key}`} value={item.alt} onChange={(alt) => onAltChange(item.key, alt)} label={`Alt text, image ${index + 1}`} />
              <div className="flex gap-2">
                <button type="button" onClick={() => onMove(item.key, -1)} disabled={disabled || index === 0} className={smallButton} title="Move earlier">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">Move image {index + 1} earlier</span>
                </button>
                <button type="button" onClick={() => onMove(item.key, 1)} disabled={disabled || index === items.length - 1} className={smallButton} title="Move later">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">Move image {index + 1} later</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(item.key)}
                  disabled={disabled}
                  className={`${smallButton} ml-auto hover:border-red-700 hover:text-red-700`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove<span className="sr-only"> image {index + 1}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
