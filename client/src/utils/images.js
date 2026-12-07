/**
 * Image helpers.
 *
 * Every image object in /data has this shape, so the same components can
 * render placeholder images today and admin-uploaded images later:
 *
 *   { provider: 'unsplash', id: '1618221195710-dd6b41faaea6', alt: '...' }
 *   { provider: 'cloudinary', url: 'https://res.cloudinary.com/...', alt: '...' }  // admin uploads
 *   { provider: 'url', url: 'https://...', alt: '...' }                           // any other URL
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
/** Turns API image data ({ url | secureUrl, alt }) into an image object for <ResponsiveImage>. */
export const cloudinaryImage = (image, fallbackAlt = '') =>
  image ? { provider: 'cloudinary', url: image.url ?? image.secureUrl, alt: image.alt || fallbackAlt } : null;

const CLOUDINARY_UPLOAD_SEGMENT = '/image/upload/';

/**
 * Adds Cloudinary delivery transformations to an upload URL:
 * automatic format (WebP/AVIF where supported), automatic quality, and the
 * requested width (and crop to `ratio`, centred on the most important area).
 */
function cloudinarySizedUrl(url, width, height) {
  const transform = ['f_auto', 'q_auto', height ? 'c_fill' : 'c_limit', height ? 'g_auto' : null, `w_${width}`, height ? `h_${height}` : null]
    .filter(Boolean)
    .join(',');
  return cloudinaryUrl(url, transform);
}

/** Inserts a Cloudinary transformation (e.g. "f_png,c_fill,w_64,h_64") into an upload URL. */
export function cloudinaryUrl(url, transform) {
  const at = url.indexOf(CLOUDINARY_UPLOAD_SEGMENT);
  if (at === -1) return url;
  const cut = at + CLOUDINARY_UPLOAD_SEGMENT.length;
  return `${url.slice(0, cut)}${transform}/${url.slice(cut)}`;
}

export function getImageSources(image, { widths = DEFAULT_WIDTHS, ratio } = {}) {
  if (image.provider === 'cloudinary') {
    const size = (w) => (ratio ? Math.round(w / ratio) : undefined);
    const fallbackWidth = widths[Math.min(2, widths.length - 1)];
    return {
      src: cloudinarySizedUrl(image.url, fallbackWidth, size(fallbackWidth)),
      srcSet: widths.map((w) => `${cloudinarySizedUrl(image.url, w, size(w))} ${w}w`).join(', '),
    };
  }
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
