import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePublishedServices } from '../../hooks/usePublishedServices.js';
import Loader from '../common/Loader.jsx';
import Reveal from '../common/Reveal.jsx';
import SectionHeading from '../common/SectionHeading.jsx';
import ServiceImage from '../services/ServiceImage.jsx';

/**
 * Editorial index of services (from the API, published only). If the admin has
 * featured some services, only those are listed here; otherwise all published
 * services are. On desktop, hovering or focusing a service swaps the large
 * preview on the left. With nothing published (or the API unreachable) the
 * section is not shown, so no placeholder services ever appear.
 */
export default function ServicesPreview() {
  const { status, services: published } = usePublishedServices();
  const [activeIndex, setActiveIndex] = useState(0);

  const featured = published.filter((service) => service.featured);
  const services = featured.length > 0 ? featured : published;
  if (status === 'error' || (status === 'ready' && services.length === 0)) return null;
  const active = services[Math.min(activeIndex, services.length - 1)];

  return (
    <section className="on-dark section bg-ink text-ivory" aria-labelledby="services-preview-title" aria-busy={status === 'loading'}>
      <div className="container-site">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            tone="dark"
            eyebrow="What we do"
            title={<span id="services-preview-title">Complete interior solutions, from structure to styling</span>}
          />
          <Link to="/services" className="link-underline shrink-0 text-gold">
            All services <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {status === 'loading' ? (
          <Loader className="mt-16 min-h-[24rem] justify-center text-ivory/70" label="Loading services" />
        ) : (
          <div className="mt-16 grid gap-12 lg:mt-20 lg:grid-cols-12">
            <div className="hidden lg:col-span-5 lg:block">
              <div className="sticky top-28">
                <div className="relative aspect-[4/5] overflow-hidden">
                  {services.map((service, index) => (
                    <ServiceImage
                      key={service.id}
                      service={service}
                      ratio={4 / 5}
                      sizes="40vw"
                      tone="dark"
                      className={`absolute inset-0 transition-opacity duration-700 ${index === activeIndex ? 'opacity-100' : 'opacity-0'}`}
                    />
                  ))}
                </div>
                <p className="mt-4 text-sm text-ivory/60" aria-live="polite">
                  {active.title}: {active.shortDescription}
                </p>
              </div>
            </div>

            <ol className="lg:col-span-7 lg:col-start-6">
              {services.map((service, index) => (
                <Reveal as="li" key={service.id} delay={index * 40} className="border-t border-white/15 last:border-b">
                  <Link
                    to={`/services#${service.slug}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-6 sm:grid-cols-[3.5rem_1fr_auto] sm:py-7"
                  >
                    <span className="text-xs tracking-widest text-gold">{String(index + 1).padStart(2, '0')}</span>
                    <span>
                      <span className="block font-display text-2xl transition-colors group-hover:text-gold sm:text-3xl">
                        {service.title}
                      </span>
                      <span className="mt-1 block text-sm text-ivory/60">{service.shortDescription}</span>
                    </span>
                    <ArrowUpRight
                      className="h-5 w-5 text-ivory/40 transition duration-500 group-hover:rotate-45 group-hover:text-gold"
                      aria-hidden="true"
                    />
                  </Link>
                </Reveal>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
