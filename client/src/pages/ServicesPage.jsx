import { ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CtaBanner from '../components/common/CtaBanner.jsx';
import ErrorFallback from '../components/common/ErrorFallback.jsx';
import Loader from '../components/common/Loader.jsx';
import PageHero from '../components/common/PageHero.jsx';
import ServiceDetail from '../components/services/ServiceDetail.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { usePublishedServices } from '../hooks/usePublishedServices.js';
import { unsplash } from '../utils/images.js';

const HERO_IMAGE = unsplash('1600585152220-90363fe7e115', 'Modern kitchen with white cabinets, wooden accents and an island');

/** Services from the API (published only). Each service is a section at /services#<slug>. */
export default function ServicesPage() {
  usePageMeta({
    title: 'Services',
    description:
      'Home, office and commercial interiors, custom furniture, sliding and aluminium windows, modular kitchens, false ceilings and civil renovation work in Mumbai.',
  });
  const { status, services, error, reload } = usePublishedServices();
  const { hash } = useLocation();

  // Links such as /services#modular-kitchens: the sections only exist once the
  // services have loaded, so scroll to the target then.
  useEffect(() => {
    if (status !== 'ready' || !hash) return undefined;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [status, hash]);

  return (
    <>
      <PageHero
        eyebrow="Our services"
        title="Everything your interior needs, in one place"
        description="From civil work and ceilings to kitchens, windows and bespoke furniture, we plan and deliver every part of your interior."
        image={HERO_IMAGE}
      />

      {status === 'loading' && <Loader className="min-h-[24rem] justify-center bg-ivory" label="Loading services" />}

      {status === 'error' && (
        <section className="bg-ivory py-20">
          <div className="container-site">
            <ErrorFallback title="Services could not be loaded" message={error} onRetry={reload} className="border border-sand bg-white py-12" />
          </div>
        </section>
      )}

      {status === 'ready' && services.length === 0 && (
        <section className="bg-ivory py-20 sm:py-24" aria-labelledby="services-empty-title">
          <div className="container-site max-w-2xl text-center">
            <h2 id="services-empty-title" className="heading-md">
              Our service details are being updated
            </h2>
            <p className="lead mt-6">Please get in touch and tell us about your space. We will be happy to explain how we can help.</p>
            <Link to="/contact" className="btn-primary mt-10">
              Contact us <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {status === 'ready' && services.length > 0 && (
        <>
          {/* Quick index */}
          <nav aria-label="Services on this page" className="border-b border-sand bg-paper">
            <div className="container-site py-8">
              <ul className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((service, index) => (
                  <li key={service.id}>
                    <a
                      href={`#${service.slug}`}
                      className="group flex items-baseline gap-4 border-b border-sand/70 py-3 text-ink transition-colors hover:text-bronze"
                    >
                      <span className="text-xs tracking-widest text-bronze">{String(index + 1).padStart(2, '0')}</span>
                      <span className="font-display text-xl">{service.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <section className="bg-ivory" aria-label="Service details">
            <div className="container-site">
              {services.map((service, index) => (
                <ServiceDetail key={service.id} service={service} index={index} />
              ))}
            </div>
          </section>
        </>
      )}

      <CtaBanner
        eyebrow="Not sure where to start?"
        title="Tell us about your space"
        text="Whether it is a single room or a complete home or office, share your requirements and we will suggest the right combination of services."
      />
    </>
  );
}
