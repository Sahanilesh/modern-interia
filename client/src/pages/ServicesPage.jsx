import CtaBanner from '../components/common/CtaBanner.jsx';
import PageHero from '../components/common/PageHero.jsx';
import ServiceDetail from '../components/services/ServiceDetail.jsx';
import { SERVICES } from '../data/services.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { unsplash } from '../utils/images.js';

const HERO_IMAGE = unsplash('1600585152220-90363fe7e115', 'Modern kitchen with white cabinets, wooden accents and an island');

export default function ServicesPage() {
  usePageMeta({
    title: 'Services',
    description:
      'Home, office and commercial interiors, custom furniture, sliding and aluminium windows, modular kitchens, false ceilings and civil renovation work in Mumbai.',
  });

  return (
    <>
      <PageHero
        eyebrow="Our services"
        title="Everything your interior needs, in one place"
        description="From civil work and ceilings to kitchens, windows and bespoke furniture, we plan and deliver every part of your interior."
        image={HERO_IMAGE}
      />

      {/* Quick index */}
      <nav aria-label="Services on this page" className="border-b border-sand bg-paper">
        <div className="container-site py-8">
          <ul className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service, index) => (
              <li key={service.slug}>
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
          {SERVICES.map((service, index) => (
            <ServiceDetail key={service.slug} service={service} index={index} />
          ))}
        </div>
      </section>

      <CtaBanner
        eyebrow="Not sure where to start?"
        title="Tell us about your space"
        text="Whether it is a single room or a complete home or office, share your requirements and we will suggest the right combination of services."
      />
    </>
  );
}
