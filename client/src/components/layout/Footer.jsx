import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SOCIAL_PLATFORMS } from '../../config/settings.js';
import { NAV_LINKS } from '../../config/site.js';
import { usePublishedServices } from '../../hooks/usePublishedServices.js';
import { useBusinessContact, useSiteSettings } from '../../hooks/useSiteSettings.js';
import Logo from '../common/Logo.jsx';

function FooterHeading({ children }) {
  return <h2 className="mb-6 text-[0.68rem] font-medium tracking-[0.3em] text-gold uppercase">{children}</h2>;
}

const linkClass = 'text-sm text-ivory/70 transition-colors hover:text-ivory';

export default function Footer() {
  // Published services from the API (shared request); a plain link until they load.
  const { services } = usePublishedServices();
  const { settings } = useSiteSettings();
  const contact = useBusinessContact();
  const socialLinks = Object.entries(SOCIAL_PLATFORMS)
    .map(([field, { label }]) => ({ label, url: settings.social[field] }))
    .filter((link) => link.url);

  return (
    <footer className="on-dark bg-ink text-ivory">
      <div className="container-site grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10 lg:py-24">
        <div className="sm:col-span-2 lg:col-span-4">
          <Logo light />
          <p className="mt-6 max-w-xs font-display text-2xl leading-snug text-ivory/80 italic">{settings.business.tagline}</p>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-ivory/60">{settings.footer.footerDescription}</p>
          <a href={contact.whatsapp()} target="_blank" rel="noopener noreferrer" className="btn-gold mt-8">
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp Us
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>

        <nav className="lg:col-span-2" aria-label="Footer">
          <FooterHeading>Explore</FooterHeading>
          <ul className="space-y-3">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="lg:col-span-3" aria-label="Services">
          <FooterHeading>Services</FooterHeading>
          <ul className="space-y-3">
            {services.length > 0 ? (
              services.map((service) => (
                <li key={service.id}>
                  <Link to={`/services#${service.slug}`} className={linkClass}>
                    {service.title}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link to="/services" className={linkClass}>
                  Our services
                </Link>
              </li>
            )}
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <FooterHeading>Contact</FooterHeading>
          <address className="space-y-4 not-italic">
            <a href={contact.telHref} className={`flex items-center gap-3 ${linkClass}`}>
              <Phone className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              {contact.phone}
            </a>
            <a href={contact.mailto()} className={`flex items-center gap-3 break-all ${linkClass}`}>
              <Mail className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              {contact.email}
            </a>
            <p className="flex items-start gap-3 text-sm text-ivory/70">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              {contact.address}
            </p>
          </address>

          {socialLinks.length > 0 && (
            <nav aria-label="Social media" className="mt-8">
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {socialLinks.map((link) => (
                  <li key={link.label}>
                    <a href={link.url} target="_blank" rel="noopener noreferrer" className="link-underline text-xs text-ivory/80">
                      {link.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-3 py-6 text-xs text-ivory/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.footer.copyrightText}
          </p>
          <p>Images labelled as inspiration are stock photographs, not completed client projects.</p>
        </div>
      </div>
    </footer>
  );
}
