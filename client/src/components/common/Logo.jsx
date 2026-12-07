import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { cloudinaryUrl } from '../../utils/images.js';

/**
 * The uploaded logo (Settings > Branding), or the wordmark built from the
 * business name: the last word is highlighted, as in "Modern Interia".
 * `light` for dark backgrounds, `compact` for narrow spaces such as the admin sidebar.
 */
export default function Logo({ light = false, compact = false, onClick }) {
  const { settings } = useSiteSettings();
  const name = settings.business.businessName;
  const logo = settings.branding.logo;

  if (logo?.url) {
    return (
      <Link to="/" onClick={onClick} className="flex items-center" aria-label={`${name}, home`}>
        <img
          src={cloudinaryUrl(logo.url, 'f_auto,q_auto,c_limit,h_120')}
          alt=""
          className={`${compact ? 'h-8 max-w-[150px]' : 'h-9 max-w-[180px] sm:h-10 sm:max-w-[220px]'} w-auto object-contain`}
        />
      </Link>
    );
  }

  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : '';
  const textSize = compact ? 'text-base tracking-[0.16em]' : 'text-lg tracking-[0.22em] sm:text-xl';
  return (
    <Link to="/" onClick={onClick} className="group flex items-center gap-3" aria-label={`${name}, home`}>
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center border border-gold font-display text-lg text-gold transition group-hover:bg-gold group-hover:text-ink"
      >
        {name.trim().charAt(0).toUpperCase()}
      </span>
      <span
        aria-hidden="true"
        className={`font-display leading-none whitespace-nowrap uppercase ${textSize} ${light ? 'text-ivory' : 'text-ink'}`}
      >
        {words.join(' ')}
        {last && <span className={light ? 'text-gold' : 'text-bronze'}> {last}</span>}
      </span>
    </Link>
  );
}
