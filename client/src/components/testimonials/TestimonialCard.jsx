import { Quote } from 'lucide-react';
import StarRating from '../common/StarRating.jsx';

/** "Home interiors · Andheri, Mumbai" (only the parts that exist). */
export const testimonialMeta = (t) => [t.projectType, t.location].filter(Boolean).join(' · ');

/**
 * One testimonial, as visitors see it. Used on the homepage and in the
 * admin form's live preview, so the preview is exactly what will be published.
 *
 * variant="featured": large editorial quote. variant="standard": compact card;
 * highlight adds a gold border (used for further featured testimonials).
 * compact shrinks the featured layout for narrow containers (admin preview).
 * Text is rendered as plain text (React escapes it); line breaks are kept.
 */
export default function TestimonialCard({ testimonial: t, variant = 'standard', highlight = false, compact = false, className = '' }) {
  const featured = variant === 'featured';
  const meta = testimonialMeta(t);
  const long = (t.review?.length ?? 0) > 320;

  if (featured) {
    return (
      <figure className={`relative border border-gold/50 bg-white ${compact ? 'px-5 py-8' : 'px-6 py-10 sm:px-12 sm:py-14'} ${className}`}>
        <Quote className="h-9 w-9 text-gold" aria-hidden="true" strokeWidth={1.25} />
        <StarRating rating={t.rating} size="h-5 w-5" className="mt-6" />
        <blockquote
          className={`mt-6 max-w-4xl font-display leading-snug whitespace-pre-line text-ink ${
            compact || long ? 'text-2xl sm:text-[1.7rem]' : 'text-[1.7rem] sm:text-4xl'
          }`}
        >
          <p>{t.review}</p>
        </blockquote>
        <figcaption className="mt-8 flex flex-col gap-1 border-t border-sand pt-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <span>
            <span className="block font-medium text-ink">{t.customerName}</span>
            {t.designation && <span className="mt-0.5 block text-sm text-stone">{t.designation}</span>}
          </span>
          {meta && <span className="text-[0.7rem] tracking-[0.2em] text-bronze uppercase">{meta}</span>}
        </figcaption>
      </figure>
    );
  }

  return (
    <figure className={`flex h-full flex-col border bg-white p-6 sm:p-8 ${highlight ? 'border-gold/60' : 'border-sand'} ${className}`}>
      <StarRating rating={t.rating} />
      <blockquote className="mt-5 flex-1 text-[0.95rem] leading-relaxed whitespace-pre-line text-ink/85">
        <p>“{t.review}”</p>
      </blockquote>
      <figcaption className="mt-6 border-t border-sand pt-5">
        <span className="block font-display text-xl text-ink">{t.customerName}</span>
        {t.designation && <span className="mt-0.5 block text-sm text-stone">{t.designation}</span>}
        {meta && <span className="mt-2 block text-[0.65rem] tracking-[0.2em] text-bronze uppercase">{meta}</span>}
      </figcaption>
    </figure>
  );
}
