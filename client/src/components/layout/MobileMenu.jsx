import { ArrowRight, Mail, MessageCircle, Phone, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { NAV_LINKS } from '../../config/site.js';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { useBusinessContact } from '../../hooks/useSiteSettings.js';
import Logo from '../common/Logo.jsx';

/**
 * Full-screen navigation for phones and tablets. Behaves as a modal dialog:
 * focus is trapped inside, Escape closes it and focus returns to the toggle.
 */
export default function MobileMenu({ open, onClose }) {
  const contact = useBusinessContact();
  const panelRef = useRef(null);
  useBodyScrollLock(open);
  useFocusTrap(panelRef, open, onClose);

  // Close automatically if the window is resized up to desktop width.
  useEffect(() => {
    if (!open) return undefined;
    const media = window.matchMedia('(min-width: 1280px)');
    const onChange = (event) => event.matches && onClose();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      className="on-dark fixed inset-0 z-50 flex animate-fade-up flex-col overflow-y-auto bg-ink text-ivory [animation-duration:400ms] xl:hidden"
    >
      <div className="container-site flex items-center justify-between py-5">
        <Logo light onClick={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="-mr-2 flex h-11 w-11 items-center justify-center text-ivory"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <nav className="container-site flex flex-1 flex-col justify-center py-8" aria-label="Mobile">
        <ul className="flex flex-col">
          {NAV_LINKS.map((link, index) => (
            <li key={link.to} className="border-b border-white/10">
              <NavLink
                to={link.to}
                end={link.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-baseline gap-5 py-4 font-display text-3xl transition-colors sm:text-4xl ${
                    isActive ? 'text-gold' : 'text-ivory hover:text-gold'
                  }`
                }
              >
                <span className="font-sans text-xs tracking-widest text-ivory/40">{String(index + 1).padStart(2, '0')}</span>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <Link to="/contact" onClick={onClose} className="btn-gold mt-10 w-full sm:w-auto sm:self-start">
          Get a Quote <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </nav>

      <div className="container-site flex flex-col gap-3 border-t border-white/10 py-6 text-sm text-ivory/70">
        <a href={contact.telHref} className="flex items-center gap-3 hover:text-gold">
          <Phone className="h-4 w-4 text-gold" aria-hidden="true" /> {contact.phone}
        </a>
        <a href={contact.mailto()} className="flex items-center gap-3 break-all hover:text-gold">
          <Mail className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> {contact.email}
        </a>
        <a href={contact.whatsapp()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-gold">
          <MessageCircle className="h-4 w-4 text-gold" aria-hidden="true" /> WhatsApp us
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
