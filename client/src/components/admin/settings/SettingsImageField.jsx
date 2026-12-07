import { ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { SETTINGS_IMAGES, SETTINGS_LIMITS } from '../../../config/settings.js';
import { cloudinaryUrl } from '../../../utils/images.js';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Reads the real pixel size of a chosen file in the browser. */
async function readFileSize(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Same rules as the server (type, file size, minimum size, square favicon). Returns an error message or ''. */
export async function checkSettingsImage(field, file) {
  const rule = SETTINGS_IMAGES[field];
  if (!TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP image.';
  const maxBytes = rule.maxBytes ?? SETTINGS_LIMITS.maxFileBytes;
  if (file.size > maxBytes) return `${rule.label} must be ${maxBytes / (1024 * 1024)} MB or smaller.`;
  let size;
  try {
    size = await readFileSize(file);
  } catch {
    return 'This file could not be read as an image.';
  }
  if (size.width < rule.minWidth || size.height < rule.minHeight) {
    return `${rule.label} must be at least ${rule.minWidth} × ${rule.minHeight} px (this one is ${size.width} × ${size.height} px).`;
  }
  if (rule.square && Math.abs(size.width - size.height) > Math.max(1, Math.round(size.width * 0.02))) {
    return `${rule.label} must be square (this one is ${size.width} × ${size.height} px).`;
  }
  return '';
}

/**
 * One settings image: the saved image (or none), a newly chosen file waiting
 * to be saved, or the saved image marked for removal. Nothing is uploaded or
 * deleted until the section is saved.
 *
 * state: { file, preview, remove, alt, error, altError }
 */
export default function SettingsImageField({ field, saved, state, onChange, hint, disabled, previewClassName = 'aspect-[16/9] w-full max-w-md' }) {
  const rule = SETTINGS_IMAGES[field];
  const inputRef = useRef(null);
  const id = useId();
  const altId = `${field}-alt`;

  // Release the object URL of a chosen file when it is replaced or the field unmounts.
  useEffect(() => () => state.preview && URL.revokeObjectURL(state.preview), [state.preview]);

  async function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const error = await checkSettingsImage(field, file);
    if (error) {
      onChange({ ...state, error });
      return;
    }
    onChange({ ...state, file, preview: URL.createObjectURL(file), remove: false, error: '' });
  }

  const showing = state.file ? 'new' : saved && !state.remove ? 'saved' : 'none';
  const previewSrc = showing === 'new' ? state.preview : showing === 'saved' ? cloudinaryUrl(saved.secureUrl, 'f_auto,q_auto,c_limit,w_800') : null;
  const errorId = `${field}-error`;

  return (
    <div className="space-y-4" role="group" aria-labelledby={`${id}-label`}>
      <div>
        <p id={`${id}-label`} className="text-xs tracking-[0.2em] text-stone uppercase">
          {rule.label}
        </p>
        {hint && <p className="mt-1.5 text-xs text-stone">{hint}</p>}
        <p className="mt-1 text-xs text-stone">
          JPEG, PNG or WebP, at least {rule.minWidth} × {rule.minHeight} px{rule.square ? ', square' : ''}, up to{' '}
          {(rule.maxBytes ?? SETTINGS_LIMITS.maxFileBytes) / (1024 * 1024)} MB.
        </p>
      </div>

      <div className={`relative flex items-center justify-center overflow-hidden border border-sand bg-[repeating-conic-gradient(#f1ebe1_0%_25%,#fbf8f3_0%_50%)] bg-[length:20px_20px] ${previewClassName}`}>
        {previewSrc ? (
          <img src={previewSrc} alt={showing === 'new' ? `New ${rule.label.toLowerCase()} (not saved yet)` : `Current ${rule.label.toLowerCase()}`} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="px-4 text-center text-xs tracking-[0.16em] text-stone uppercase">
            {state.remove ? 'Will be removed when you save' : 'No image uploaded'}
          </span>
        )}
        {showing === 'new' && (
          <span className="absolute top-2 left-2 bg-ink/80 px-2 py-1 text-[0.6rem] tracking-[0.16em] text-ivory uppercase">Not saved yet</span>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          ref={inputRef}
          id={`${field}-file`}
          type="file"
          accept={TYPES.join(',')}
          className="sr-only"
          onChange={choose}
          disabled={disabled}
          aria-describedby={state.error ? errorId : undefined}
        />
        <button type="button" className="btn-outline min-h-11 px-4" onClick={() => inputRef.current?.click()} disabled={disabled}>
          <ImagePlus className="h-4 w-4" aria-hidden="true" /> {saved || state.file ? `Replace ${rule.label.toLowerCase()}` : `Upload ${rule.label.toLowerCase()}`}
        </button>
        {(state.file || state.remove) && (
          <button
            type="button"
            className="btn-outline min-h-11 px-4"
            onClick={() => onChange({ ...state, file: null, preview: null, remove: false, error: '' })}
            disabled={disabled}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Undo
          </button>
        )}
        {saved && !state.remove && !state.file && (
          <button
            type="button"
            className="btn-outline min-h-11 px-4 text-red-700"
            onClick={() => onChange({ ...state, remove: true, error: '' })}
            disabled={disabled}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove {rule.label.toLowerCase()}
          </button>
        )}
      </div>
      {state.error && (
        <p id={errorId} role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}

      {rule.altField && (showing !== 'none') && (
        <div>
          <label htmlFor={altId} className="mb-2 block text-xs tracking-[0.2em] text-stone uppercase">
            {rule.label} alt text
          </label>
          <input
            id={altId}
            type="text"
            className="input-field"
            maxLength={SETTINGS_LIMITS.alt}
            value={state.alt}
            onChange={(event) => onChange({ ...state, alt: event.target.value, altError: '' })}
            disabled={disabled}
            aria-invalid={Boolean(state.altError)}
            aria-describedby={`${altId}-hint`}
          />
          <p id={`${altId}-hint`} className={`mt-1.5 text-xs ${state.altError ? 'text-red-700' : 'text-stone'}`}>
            {state.altError || 'Describe the photo for visitors using screen readers.'}
          </p>
        </div>
      )}
    </div>
  );
}
