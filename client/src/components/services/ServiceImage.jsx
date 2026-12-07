import { DEFAULT_SERVICE_IMAGES } from '../../data/serviceImages.js';
import { cloudinaryImage } from '../../utils/images.js';
import ResponsiveImage from '../common/ResponsiveImage.jsx';

/**
 * A service's photo: the one uploaded in the dashboard; otherwise the default
 * photo for the initial services (data/serviceImages.js); otherwise a plain
 * styled panel with the service name.
 * tone="dark" is for the dark homepage section.
 */
export default function ServiceImage({ service, ratio, sizes, className = '', tone = 'light' }) {
  if (service.image) {
    return <ResponsiveImage image={cloudinaryImage(service.image, service.title)} ratio={ratio} sizes={sizes} className={className} />;
  }
  const fallback = DEFAULT_SERVICE_IMAGES[service.slug];
  if (fallback) {
    return <ResponsiveImage image={fallback} ratio={ratio} sizes={sizes} className={className} />;
  }
  const dark = tone === 'dark';
  return (
    <div
      role="img"
      aria-label={service.title}
      style={ratio ? { aspectRatio: ratio } : undefined}
      /* Text sits at the top: the Services page overlays the service number at the bottom left. */
      className={`flex flex-col justify-start overflow-hidden p-8 sm:p-10 ${
        dark ? 'bg-gradient-to-br from-ink-soft to-ink text-gold' : 'bg-gradient-to-br from-sand to-taupe/50 text-bronze'
      } ${className}`}
    >
      <span aria-hidden="true" className={`h-px w-12 ${dark ? 'bg-gold/60' : 'bg-bronze/50'}`} />
      <span aria-hidden="true" className={`mt-5 font-display text-4xl leading-tight sm:text-5xl ${dark ? 'text-ivory' : 'text-ink/80'}`}>
        {service.title}
      </span>
      {service.category && (
        <span aria-hidden="true" className="mt-3 text-[0.65rem] tracking-[0.25em] uppercase">
          {service.category}
        </span>
      )}
    </div>
  );
}
