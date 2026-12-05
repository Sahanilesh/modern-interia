/**
 * Image helpers.
 *
 * Every image object in /data has this shape, so the same components can
 * render placeholder images today and admin-uploaded images later:
 *
 *   { provider: 'unsplash', id: '1618221195710-dd6b41faaea6', alt: '...' }
 *   { provider: 'url', url: 'https://res.cloudinary.com/...', alt: '...' }   // future uploads
 *
 * Placeholder photos are hot-linked from Unsplash's CDN under the Unsplash
 * License (https://unsplash.com/license). They are NOT Modern Interia projects.
 * See client/IMAGE_CREDITS.md for the full list.
 */
const UNSPLASH_BASE = 'https://images.unsplash.com/photo-';
export const DEFAULT_WIDTHS = [480, 768, 1080, 1440, 1920];

export const unsplash = (id, alt) => ({ provider: 'unsplash', id, alt });

function unsplashUrl(id, width, height) {
  const params = new URLSearchParams({ auto: 'format', fit: 'crop', q: '75', w: String(width) });
  if (height) params.set('h', String(height));
  return `${UNSPLASH_BASE}${id}?${params}`;
}

/**
 * Returns { src, srcSet } for an image object.
 * ratio (width / height) crops Unsplash images server-side to a consistent shape.
 */
export function getImageSources(image, { widths = DEFAULT_WIDTHS, ratio } = {}) {
  if (image.provider === 'unsplash') {
    const size = (w) => (ratio ? Math.round(w / ratio) : undefined);
    const fallbackWidth = widths[Math.min(2, widths.length - 1)];
    return {
      src: unsplashUrl(image.id, fallbackWidth, size(fallbackWidth)),
      srcSet: widths.map((w) => `${unsplashUrl(image.id, w, size(w))} ${w}w`).join(', '),
    };
  }
  return { src: image.url, srcSet: undefined };
}
