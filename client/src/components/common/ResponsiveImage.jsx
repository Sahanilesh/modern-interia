import { useState } from 'react';
import { getImageSources } from '../../utils/images.js';

/**
 * Renders an image object from /data with a responsive srcset.
 *
 * - `sizes` tells the browser how wide the image is displayed, so it downloads
 *   the smallest suitable file.
 * - `ratio` (width / height) crops on the CDN for consistent shapes.
 * - `priority` loads eagerly (use only for above-the-fold images like the hero).
 * - Positioning comes from `className` (e.g. "absolute inset-0"); the wrapper
 *   deliberately sets no position of its own so it never overrides that.
 * - If the image fails to load, a neutral tone panel is shown instead of a broken icon.
 */
export default function ResponsiveImage({
  image,
  sizes = '100vw',
  ratio,
  widths,
  priority = false,
  className = '',
  imgClassName = '',
}) {
  const [failed, setFailed] = useState(false);
  const { src, srcSet } = getImageSources(image, { ratio, widths });

  return (
    <div
      className={`overflow-hidden bg-sand ${className}`}
      // Reserve space before the image loads to prevent layout shift.
      style={ratio ? { aspectRatio: ratio } : undefined}
    >
      {failed ? (
        <div role="img" aria-label={image.alt} className="h-full w-full bg-gradient-to-br from-sand to-taupe/60" />
      ) : (
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={image.alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
}
