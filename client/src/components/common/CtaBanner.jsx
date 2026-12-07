import { ArrowRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBusinessContact, useSiteSettings } from '../../hooks/useSiteSettings.js';
import Reveal from './Reveal.jsx';
import ResponsiveImage from './ResponsiveImage.jsx';
import { unsplash } from '../../utils/images.js';

const CTA_IMAGE = unsplash('1616486338812-3dadae4b4ace', 'Calm neutral living room with soft furnishings');

/**
 * Closing call-to-action used on several pages. Without a title/text, the
 * call-to-action heading and description from the Footer settings are used.
 */
export default function CtaBanner({ eyebrow = 'Start your project', title, text }) {
  const { settings } = useSiteSettings();
  const contact = useBusinessContact();
  return (
    <section className="on-dark relative isolate overflow-hidden bg-ink text-ivory">
      <ResponsiveImage image={CTA_IMAGE} sizes="100vw" className="absolute inset-0 -z-10 bg-ink" imgClassName="opacity-35" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-ink/65" />
      <div className="container-site section">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="eyebrow eyebrow-light justify-center">{eyebrow}</p>
          <h2 className="heading-lg mt-5">{title || settings.footer.footerCTAHeading}</h2>
          <p className="mx-auto mt-6 max-w-2xl leading-relaxed text-ivory/75 sm:text-lg">{text || settings.footer.footerCTADescription}</p>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link to="/contact" className="btn-gold">
              Get a Free Consultation <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a href={contact.whatsapp()} target="_blank" rel="noopener noreferrer" className="btn-outline-light">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Chat on WhatsApp
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
