import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { getImageSources } from '../../utils/images.js';
import SampleBadge from '../common/SampleBadge.jsx';

/**
 * Accessible image lightbox (modal dialog).
 * Keyboard: Escape closes, ← / → move between images, Tab stays inside.
 * Clicking the dark backdrop also closes it. Focus returns to the opening tile.
 * `badgeLabel` marks placeholder images; pass null for real project photos.
 */
export default function Lightbox({ items, index, onClose, onNavigate, categoryLabel, badgeLabel = 'Inspiration image' }) {
  const dialogRef = useRef(null);
  const open = index !== null && items[index] !== undefined;
  useBodyScrollLock(open);
  useFocusTrap(dialogRef, open, onClose);

  const count = items.length;
  const show = useCallback((next) => onNavigate((next + count) % count), [count, onNavigate]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'ArrowRight') show(index + 1);
      if (event.key === 'ArrowLeft') show(index - 1);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, index, show]);

  // Preload neighbours so next/previous feel instant.
  useEffect(() => {
    if (!open || count < 2) return;
    [index + 1, index - 1].forEach((i) => {
      const neighbour = items[(i + count) % count];
      const img = new Image();
      img.src = getImageSources(neighbour.image, { widths: [1600] }).src;
    });
  }, [open, index, items, count]);

  if (!open) return null;

  const item = items[index];
  const { src, srcSet } = getImageSources(item.image, { widths: [960, 1600, 2200] });
  const titleId = `lightbox-title-${item.id}`;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="on-dark fixed inset-0 z-50 flex animate-fade-up flex-col bg-ink/97 text-ivory [animation-duration:300ms]"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="flex items-center justify-between px-4 py-4 sm:px-8">
        <p className="text-xs tracking-[0.25em] text-ivory/60 uppercase" aria-live="polite">
          {index + 1} / {count}
        </p>
        <button
          type="button"
          onClick={onClose}
          data-autofocus
          aria-label="Close image viewer"
          className="flex h-11 w-11 items-center justify-center text-ivory transition hover:text-gold"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20"
        onClick={(event) => event.target === event.currentTarget && onClose()}
      >
        <figure className="relative flex max-h-full flex-col items-center">
          <img
            key={item.id}
            src={src}
            srcSet={srcSet}
            sizes="90vw"
            alt={item.image.alt}
            className="max-h-[calc(100svh-11rem)] w-auto max-w-full animate-fade-up object-contain [animation-duration:400ms]"
          />
          {badgeLabel && <SampleBadge label={badgeLabel} className="absolute top-3 left-3" />}
          <figcaption className="mt-4 text-center">
            <span id={titleId} className="block font-display text-2xl">
              {item.caption}
            </span>
            {categoryLabel && (
              <span className="mt-1 block text-xs tracking-[0.25em] text-gold uppercase">
                {categoryLabel(item.category)}
                {item.location ? ` · ${item.location}` : ''}
              </span>
            )}
            {item.description && <span className="mx-auto mt-2 block max-w-2xl text-sm text-ivory/75">{item.description}</span>}
          </figcaption>
        </figure>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => show(index - 1)}
              aria-label="Previous image"
              className="absolute bottom-1/2 left-2 flex h-12 w-12 translate-y-1/2 items-center justify-center border border-white/20 bg-ink/60 transition hover:border-gold hover:text-gold sm:left-6"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => show(index + 1)}
              aria-label="Next image"
              className="absolute right-2 bottom-1/2 flex h-12 w-12 translate-y-1/2 items-center justify-center border border-white/20 bg-ink/60 transition hover:border-gold hover:text-gold sm:right-6"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
