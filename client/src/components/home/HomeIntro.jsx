import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { unsplash } from '../../utils/images.js';
import Reveal from '../common/Reveal.jsx';
import ResponsiveImage from '../common/ResponsiveImage.jsx';

const IMAGES = {
  main: unsplash('1600607687939-ce8a6c25118c', 'Open-plan living room with a white sofa and a warm timber feature wall'),
  detail: unsplash('1618219908412-a29a1bb7b86e', 'Cane-front sideboard with a round mirror and pendant lamp'),
};

export default function HomeIntro() {
  const { businessName } = useSiteSettings().settings.business;
  return (
    <section id="introduction" className="section scroll-mt-20 bg-ivory">
      <div className="container-site grid items-center gap-16 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-6 xl:col-span-5">
          <p className="eyebrow">Welcome to {businessName}</p>
          <h2 className="heading-lg mt-5">Interiors designed around the way you live and work</h2>
          <div className="lead mt-8 space-y-5">
            <p>
              Modern Interia is an interior design and contracting studio based in Mumbai. We create complete interiors for{' '}
              <strong className="font-medium text-ink">residential</strong> clients (apartments, villas and family homes) and for{' '}
              <strong className="font-medium text-ink">commercial</strong> clients, including offices, retail stores and hospitality
              spaces.
            </p>
            <p>
              Because we handle design and execution together, one team takes care of everything: civil work and false ceilings,
              windows, modular kitchens and custom furniture. Your vision is carried through to the final detail.
            </p>
          </div>
          <Link to="/about" className="link-underline mt-10 text-ink">
            More about us <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="relative lg:col-span-6 lg:col-start-7 xl:col-span-6 xl:col-start-7">
          <Reveal>
            <ResponsiveImage
              image={IMAGES.main}
              ratio={4 / 5}
              sizes="(min-width: 1024px) 45vw, 90vw"
              className="aspect-[4/5] w-full sm:ml-auto sm:w-4/5"
            />
          </Reveal>
          <Reveal
            delay={200}
            className="absolute -bottom-10 left-0 hidden w-2/5 border-8 border-ivory sm:block lg:-left-10"
          >
            <ResponsiveImage image={IMAGES.detail} ratio={3 / 4} sizes="20vw" className="aspect-[3/4] w-full" />
          </Reveal>
          <p className="mt-4 text-right text-[0.65rem] tracking-[0.2em] text-stone uppercase">Inspiration imagery</p>
        </div>
      </div>
    </section>
  );
}
