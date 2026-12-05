import { Expand } from 'lucide-react';
import ResponsiveImage from '../common/ResponsiveImage.jsx';

/**
 * Uniform responsive grid; each tile is a button that opens the lightbox.
 * `sample` marks placeholder (inspiration) images in the accessible label;
 * pass false for real gallery photos.
 */
export default function GalleryGrid({ items, onOpen, sample = true }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
      {items.map((item, index) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => onOpen(index)}
            className="group relative block w-full overflow-hidden text-left"
            aria-label={`View larger: ${item.caption}${sample ? ' (inspiration image)' : ''}`}
          >
            <ResponsiveImage
              image={item.image}
              ratio={4 / 5}
              sizes="(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw"
              widths={[480, 768, 1080]}
              className="w-full"
              imgClassName="img-zoom"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-end bg-gradient-to-t from-ink/75 via-ink/0 to-transparent p-5 opacity-100 transition-opacity duration-500 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
            >
              <span className="flex w-full items-center justify-between gap-4 text-ivory">
                <span className="font-display text-xl">{item.caption}</span>
                <Expand className="h-4 w-4 shrink-0" />
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
