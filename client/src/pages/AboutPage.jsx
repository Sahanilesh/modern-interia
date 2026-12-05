import { Check } from 'lucide-react';
import CtaBanner from '../components/common/CtaBanner.jsx';
import PageHero from '../components/common/PageHero.jsx';
import ResponsiveImage from '../components/common/ResponsiveImage.jsx';
import Reveal from '../components/common/Reveal.jsx';
import SectionHeading from '../components/common/SectionHeading.jsx';
import ProcessSteps from '../components/home/ProcessSteps.jsx';
import { SITE } from '../config/site.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { unsplash } from '../utils/images.js';

const IMAGES = {
  hero: unsplash('1600210492486-724fe5c67fb0', 'Bright living room with a gallery wall, leather sofa and indoor plants'),
  intro: unsplash('1617806118233-18e1de247200', 'Dining area with green velvet chairs and a sculptural chandelier'),
  residential: unsplash('1505693416388-ac5ce068fe85', 'Classic bedroom with a tufted headboard and soft furnishings'),
  commercial: unsplash('1524758631624-e2822e304c36', 'Office lounge with designer chairs and glass partitions'),
};

const PRINCIPLES = [
  {
    title: 'Function first',
    text: 'A space has to work for the people using it. We begin with movement, storage, light and daily routines.',
  },
  {
    title: 'Timeless aesthetics',
    text: 'We favour balanced proportions, natural textures and considered details that stay beautiful for years.',
  },
  {
    title: 'Careful craftsmanship',
    text: 'Good design depends on good execution, so we pay close attention to materials, finishing and detail.',
  },
];

const FOCUS_AREAS = [
  {
    key: 'residential',
    eyebrow: 'Residential',
    title: 'Homes made personal',
    text: 'For apartments, villas and independent homes, we create interiors that reflect your personality and simplify everyday life.',
    items: ['Living and dining rooms', 'Bedrooms and wardrobes', 'Modular kitchens', 'Renovation of existing homes'],
  },
  {
    key: 'commercial',
    eyebrow: 'Commercial',
    title: 'Spaces that work for business',
    text: 'For offices, retail stores, showrooms and hospitality spaces, we design interiors that support your team and impress your customers.',
    items: ['Offices and workspaces', 'Retail stores and showrooms', 'Cafés and restaurants', 'Reception and client areas'],
  },
];

export default function AboutPage() {
  usePageMeta({
    title: 'About Us',
    description:
      'Learn about Modern Interia, a Mumbai interior design and contracting studio creating functional, elegant interiors for homes and commercial spaces.',
  });

  return (
    <>
      <PageHero
        eyebrow="About Modern Interia"
        title="Thoughtful interiors, carefully built"
        description={`An interior design and contracting studio in ${SITE.city}, creating spaces that are as practical as they are beautiful.`}
        image={IMAGES.hero}
      />

      {/* Introduction */}
      <section className="section bg-ivory">
        <div className="container-site grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-6">
            <SectionHeading eyebrow="Who we are" title="Design and contracting, brought together" />
            <div className="lead mt-8 space-y-5">
              <p>
                Modern Interia is an interior design and contracting business based in {SITE.location}. We work with homeowners
                and businesses to plan, design and build interiors, from a single room to a complete space.
              </p>
              <p>
                Our services cover the full journey of an interior project: civil and renovation work, false ceilings, sliding
                and aluminium windows, modular kitchens and custom furniture. Because design and execution sit with one team,
                ideas are carried through faithfully and coordination stays simple.
              </p>
            </div>
          </Reveal>
          <Reveal delay={150} className="lg:col-span-5 lg:col-start-8">
            <ResponsiveImage image={IMAGES.intro} ratio={4 / 5} sizes="(min-width: 1024px) 40vw, 100vw" className="w-full" />
            <p className="mt-4 text-[0.65rem] tracking-[0.2em] text-stone uppercase">Inspiration imagery</p>
          </Reveal>
        </div>
      </section>

      {/* Philosophy */}
      <section className="on-dark section bg-ink text-ivory" aria-labelledby="philosophy-title">
        <div className="container-site">
          <Reveal className="mx-auto max-w-4xl text-center">
            <p className="eyebrow eyebrow-light justify-center">Our philosophy</p>
            <h2 id="philosophy-title" className="mt-6 font-display text-3xl leading-snug sm:text-5xl sm:leading-tight">
              “A beautiful space should also be a practical one. We design interiors that look refined and make
              everyday life easier.”
            </h2>
          </Reveal>
          <ul className="mt-16 grid gap-10 border-t border-white/15 pt-12 md:grid-cols-3 md:gap-12">
            {PRINCIPLES.map((principle, index) => (
              <Reveal as="li" key={principle.title} delay={index * 100}>
                <span className="font-display text-4xl text-gold" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-4 font-display text-2xl">{principle.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ivory/65">{principle.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Residential & commercial focus */}
      <section className="section bg-paper" aria-labelledby="focus-title">
        <div className="container-site">
          <SectionHeading
            align="center"
            eyebrow="Who we work with"
            title={<span id="focus-title">Residential and commercial interiors</span>}
          />
          <div className="mt-16 grid gap-16 md:grid-cols-2 md:gap-10 lg:gap-16">
            {FOCUS_AREAS.map((area, index) => (
              <Reveal as="article" key={area.key} delay={index * 120}>
                <ResponsiveImage image={IMAGES[area.key]} ratio={4 / 3} sizes="(min-width: 768px) 45vw, 100vw" className="w-full" />
                <p className="eyebrow mt-8">{area.eyebrow}</p>
                <h3 className="heading-md mt-4">{area.title}</h3>
                <p className="mt-4 leading-relaxed text-stone">{area.text}</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {area.items.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-stone">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Commitment to functionality and aesthetics */}
      <section className="section bg-ivory" aria-labelledby="commitment-title">
        <div className="container-site grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Our commitment"
              title={<span id="commitment-title">Where function meets aesthetics</span>}
            />
          </div>
          <div className="grid gap-10 sm:grid-cols-2 lg:col-span-7">
            <Reveal>
              <h3 className="border-b border-sand pb-4 font-display text-2xl">Functionality</h3>
              <p className="mt-4 leading-relaxed text-stone">
                Layouts that make the most of every square foot, storage where you need it, comfortable circulation, and
                materials chosen for durability and easy maintenance.
              </p>
            </Reveal>
            <Reveal delay={120}>
              <h3 className="border-b border-sand pb-4 font-display text-2xl">Aesthetics</h3>
              <p className="mt-4 leading-relaxed text-stone">
                A cohesive palette, layered lighting, refined finishes and thoughtful details that give each space a calm,
                elegant and personal character.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <ProcessSteps />
      <CtaBanner />
    </>
  );
}
