import { Link } from 'react-router-dom';
import { SITE } from '../../config/site.js';

/** Wordmark. `light` for dark backgrounds. */
export default function Logo({ light = false, onClick }) {
  return (
    <Link to="/" onClick={onClick} className="group flex items-center gap-3" aria-label={`${SITE.name}, home`}>
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center border border-gold font-display text-lg text-gold transition group-hover:bg-gold group-hover:text-ink"
      >
        M
      </span>
      <span
        aria-hidden="true"
        className={`font-display text-lg leading-none tracking-[0.22em] whitespace-nowrap uppercase sm:text-xl ${light ? 'text-ivory' : 'text-ink'}`}
      >
        Modern <span className={light ? 'text-gold' : 'text-bronze'}>Interia</span>
      </span>
    </Link>
  );
}
