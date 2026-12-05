import { VALUES } from '../../data/company.js';
import { unsplash } from '../../utils/images.js';
import Reveal from '../common/Reveal.jsx';
import ResponsiveImage from '../common/ResponsiveImage.jsx';
import SectionHeading from '../common/SectionHeading.jsx';

const IMAGE = unsplash('1615529182904-14819c35db37', 'Living room with rattan pendant lights, a soft grey sofa and natural textures');

export default function WhyChooseUs() {
  return (
    <section className="section bg-ivory" aria-labelledby="why-title">
      <div className="container-site grid gap-16 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-5">
          <ResponsiveImage image={IMAGE} ratio={3 / 4} sizes="(min-width: 1024px) 40vw, 100vw" className="w-full" />
          <p className="mt-4 text-[0.65rem] tracking-[0.2em] text-stone uppercase">Inspiration imagery</p>
        </Reveal>

        <div className="lg:col-span-6 lg:col-start-7 lg:self-center">
          <SectionHeading
            eyebrow="Why Modern Interia"
            title={<span id="why-title">One team, from the first idea to the final detail</span>}
          />
          <ol className="mt-12 divide-y divide-sand border-y border-sand">
            {VALUES.map((value, index) => (
              <Reveal as="li" key={value.title} delay={index * 80} className="grid gap-2 py-7 sm:grid-cols-[4rem_1fr]">
                <span aria-hidden="true" className="font-display text-3xl text-bronze">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-display text-2xl">{value.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone sm:text-base">{value.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
