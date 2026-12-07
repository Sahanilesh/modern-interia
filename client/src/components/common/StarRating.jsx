import { Star } from 'lucide-react';

/**
 * Read-only 1–5 star rating. Screen readers hear "Rated 4 out of 5"
 * instead of five separate icons.
 */
export default function StarRating({ rating, max = 5, size = 'h-4 w-4', tone = 'gold', className = '' }) {
  const filled = tone === 'gold' ? 'fill-gold text-gold' : 'fill-current text-current';
  const empty = tone === 'gold' ? 'text-taupe/60' : 'text-current opacity-30';
  return (
    <span role="img" aria-label={`Rated ${rating} out of ${max}`} className={`inline-flex items-center gap-0.5 ${className}`}>
      {Array.from({ length: max }, (_, i) => (
        <Star key={i} className={`${size} ${i < rating ? filled : empty}`} aria-hidden="true" strokeWidth={1.5} />
      ))}
    </span>
  );
}
