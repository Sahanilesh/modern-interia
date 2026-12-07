import CtaBanner from '../components/common/CtaBanner.jsx';
import FeaturedProjects from '../components/home/FeaturedProjects.jsx';
import HomeHero from '../components/home/HomeHero.jsx';
import HomeIntro from '../components/home/HomeIntro.jsx';
import ProcessSteps from '../components/home/ProcessSteps.jsx';
import ServicesPreview from '../components/home/ServicesPreview.jsx';
import Testimonials from '../components/home/Testimonials.jsx';
import WhyChooseUs from '../components/home/WhyChooseUs.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';

export default function HomePage() {
  usePageMeta({
    description:
      'Modern Interia: premium interior design and contracting in Mumbai for homes, offices and commercial spaces. Modular kitchens, custom furniture, false ceilings, windows and renovation.',
  });

  return (
    <>
      <HomeHero />
      <HomeIntro />
      <ServicesPreview />
      <FeaturedProjects />
      <WhyChooseUs />
      <Testimonials />
      <ProcessSteps />
      <CtaBanner />
    </>
  );
}
