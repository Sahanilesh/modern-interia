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
  // The homepage uses the default title and description from Settings > SEO.
  usePageMeta();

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
