import { ArrowDown, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE } from '../../config/site.js';
import { unsplash } from '../../utils/images.js';
import ResponsiveImage from '../common/ResponsiveImage.jsx';
import SampleBadge from '../common/SampleBadge.jsx';

const HERO_IMAGE = unsplash(
  '1618221195710-dd6b41faaea6',
  'Sunlit contemporary living room with a grey sofa, warm wooden furniture and tall windows',
);

export default function HomeHero() {
  return (
    <section className="on-dark relative isolate flex min-h-[100svh] items-end overflow-hidden bg-ink text-ivory">
      <ResponsiveImage
        image={HERO_IMAGE}
        priority
        sizes="100vw"
        widths={[768, 1080, 1440, 1920, 2560]}
        className="absolute inset-0 -z-10 bg-ink"
        imgClassName="animate-hero-zoom"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/55 to-ink/10" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-ink/80 to-transparent" />

      <div className="container-site pt-36 pb-24 sm:pb-28 lg:pb-32">
        <div className="max-w-4xl">
          <p className="eyebrow eyebrow-light animate-fade-up">Interior Design &amp; Contracting · {SITE.city}</p>
          <h1 className="heading-xl mt-6 animate-fade-up [animation-delay:150ms]">
            Transforming Spaces.
            <br />
            <em className="font-normal text-gold">Creating Experiences.</em>
          </h1>
          <p className="mt-7 max-w-xl animate-fade-up text-base leading-relaxed text-ivory/80 [animation-delay:300ms] sm:text-lg">
            Modern Interia designs and builds refined interiors for homes, offices and commercial spaces. Every space is
            planned with care, crafted with precision and made to be lived in.
          </p>
          <div className="mt-10 flex animate-fade-up flex-col gap-4 [animation-delay:450ms] sm:flex-row">
            <Link to="/projects" className="btn-gold">
              Explore Our Work <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/contact" className="btn-outline-light">
              Get a Free Consultation
            </Link>
          </div>
        </div>
      </div>

      <SampleBadge label="Inspiration image" className="absolute top-20 right-5 sm:top-auto sm:right-28 sm:bottom-9" />

      <a
        href="#introduction"
        aria-label="Scroll to introduction"
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[0.6rem] tracking-[0.3em] text-ivory/60 uppercase transition hover:text-gold md:flex"
      >
        Scroll
        <ArrowDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
      </a>
    </section>
  );
}
