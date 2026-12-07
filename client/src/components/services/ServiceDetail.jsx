import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBusinessContact } from '../../hooks/useSiteSettings.js';
import Reveal from '../common/Reveal.jsx';
import ServiceImage from './ServiceImage.jsx';

/**
 * One service (from the API) presented as an editorial row; image side
 * alternates by index. The id is the service slug, so /services#<slug> links work.
 */
export default function ServiceDetail({ service, index }) {
  const reversed = index % 2 === 1;
  const number = String(index + 1).padStart(2, '0');
  const contact = useBusinessContact();
  const whatsappMessage = `Hello ${contact.name}, I'm interested in ${service.title}. Could you please share more details?`;
  const paragraphs = (service.description || service.shortDescription).split(/\n{2,}/);

  return (
    <article
      id={service.slug}
      aria-labelledby={`${service.slug}-title`}
      className="scroll-mt-24 border-t border-sand py-16 first:border-t-0 sm:py-20 lg:py-24"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
        <Reveal className={`lg:col-span-6 ${reversed ? 'lg:order-2' : ''}`}>
          <div className="relative">
            <ServiceImage service={service} ratio={5 / 4} sizes="(min-width: 1024px) 45vw, 100vw" className="w-full" />
            <span
              aria-hidden="true"
              className="absolute -bottom-6 left-6 font-display text-7xl leading-none text-ivory drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)] sm:text-8xl"
            >
              {number}
            </span>
          </div>
        </Reveal>

        <Reveal delay={120} className={`lg:col-span-6 ${reversed ? 'lg:order-1' : ''}`}>
          {service.category && <p className="eyebrow">{service.category}</p>}
          <h2 id={`${service.slug}-title`} className={`heading-md sm:text-5xl ${service.category ? 'mt-4' : ''}`}>
            {service.title}
          </h2>
          {paragraphs.map((text, i) => (
            <p key={i} className={`lead whitespace-pre-line ${i === 0 ? 'mt-6' : 'mt-4'}`}>
              {text}
            </p>
          ))}

          {service.features.length > 0 && (
            <>
              <h3 className="mt-8 text-[0.7rem] font-medium tracking-[0.25em] text-ink uppercase">Scope of work</h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {service.features.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-stone">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <Link to={`/contact?service=${encodeURIComponent(service.slug)}`} className="btn-primary">
              Enquire Now<span className="sr-only"> about {service.title}</span> <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={contact.whatsapp(whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline self-start text-ink sm:self-auto"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> Ask on WhatsApp
              <span className="sr-only">about {service.title} (opens in a new tab)</span>
            </a>
          </div>
        </Reveal>
      </div>
    </article>
  );
}
