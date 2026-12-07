import { ArrowRight, Menu, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { NAV_LINKS } from '../../config/site.js';
import { useBusinessContact } from '../../hooks/useSiteSettings.js';
import Logo from '../common/Logo.jsx';
import MobileMenu from './MobileMenu.jsx';

const SCROLL_THRESHOLD = 40;

/**
 * Fixed site header. Transparent with light text over the dark page heroes,
 * switching to a solid ivory bar once the user scrolls.
 */
export default function Header() {
  const contact = useBusinessContact();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const solid = scrolled;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,padding] duration-500 ${
          solid ? 'bg-ivory/95 py-3 shadow-[0_1px_0_rgba(28,26,23,0.08)] backdrop-blur-md' : 'on-dark bg-transparent py-5 lg:py-7'
        }`}
      >
        <nav className="container-site flex items-center justify-between gap-6" aria-label="Main">
          <Logo light={!solid} />

          <ul className="hidden items-center gap-8 xl:flex 2xl:gap-10">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `relative py-2 text-[0.72rem] font-medium tracking-[0.2em] uppercase transition-colors after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-current after:transition-all after:duration-500 ${
                      isActive ? 'after:w-full' : 'after:w-0 hover:after:w-full'
                    } ${solid ? 'text-ink hover:text-bronze' : 'text-ivory/85 hover:text-ivory'}`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3">
            <a
              href={contact.telHref}
              className={`hidden items-center gap-2 text-xs tracking-wider whitespace-nowrap 2xl:flex ${solid ? 'text-stone hover:text-ink' : 'text-ivory/80 hover:text-ivory'}`}
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              {contact.phone}
            </a>
            <Link to="/contact" className={`hidden whitespace-nowrap sm:inline-flex ${solid ? 'btn-primary' : 'btn-gold'} min-h-11 px-5`}>
              Get a Quote <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label="Open menu"
              className={`-mr-2 flex h-11 w-11 items-center justify-center xl:hidden ${solid ? 'text-ink' : 'text-ivory'}`}
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
