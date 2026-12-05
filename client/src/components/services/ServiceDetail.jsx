import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { whatsappHref } from '../../utils/contactLinks.js';
import Reveal from '../common/Reveal.jsx';
import ResponsiveImage from '../common/ResponsiveImage.jsx';

/** One service presented as an editorial row; image side alternates by index. */
export default function ServiceDetail({ service, index }) {
  const reversed = index % 2 === 1;
  const number = String(index + 1).padStart(2, '0');
  const whatsappMessage = `Hello Modern Interia, I'm interested in ${service.title}. Could you please share more details?`;

  return (
    <article
      id={service.slug}
      aria-labelledby={`${service.slug}-title`}
      className="scroll-mt-24 border-t border-sand py-16 first:border-t-0 sm:py-20 lg:py-24"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
        <Reveal className={`lg:col-span-6 ${reversed ? 'lg:order-2' : ''}`}>
          <div className="relative">
            <ResponsiveImage
              image={service.image}
              ratio={5 / 4}
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="w-full"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-6 left-6 font-display text-7xl leading-none text-ivory drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)] sm:text-8xl"
            >
              {number}
            </span>
          </div>
        </Reveal>

        <Reveal delay={120} className={`lg:col-span-6 ${reversed ? 'lg:order-1' : ''}`}>
          <p className="eyebrow">{service.group}</p>
          <h2 id={`${service.slug}-title`} className="heading-md mt-4 sm:text-5xl">
            {service.title}
          </h2>
          <p className="lead mt-6">{service.description}</p>

          <h3 className="mt-8 text-[0.7rem] font-medium tracking-[0.25em] text-ink uppercase">Scope of work</h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {service.scope.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-stone">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <Link to={`/contact?service=${service.slug}`} className="btn-primary">
              Enquire Now<span className="sr-only"> about {service.title}</span> <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappHref(whatsappMessage)}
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
