import { PROCESS_STEPS } from '../../data/company.js';
import Reveal from '../common/Reveal.jsx';
import SectionHeading from '../common/SectionHeading.jsx';

/**
 * Our proposed five-step way of working, presented as an intended service
 * process, not a historical achievement.
 */
export default function ProcessSteps({ tone = 'dark' }) {
  const dark = tone === 'dark';

  return (
    <section className={`section ${dark ? 'on-dark bg-ink-soft text-ivory' : 'bg-paper'}`} aria-labelledby="process-title">
      <div className="container-site">
        <SectionHeading
          tone={tone}
          align="center"
          eyebrow="Our process"
          title={<span id="process-title">How we work with you</span>}
          intro="A simple, structured process we follow on each project, so you always know what happens next."
        />

        <div className="relative mt-16 lg:mt-20">
          <span
            aria-hidden="true"
            className={`absolute top-7 right-[10%] left-[10%] hidden h-px lg:block ${dark ? 'bg-white/15' : 'bg-sand'}`}
          />
          <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {PROCESS_STEPS.map(({ title, text, icon: Icon }, index) => (
              <Reveal as="li" key={title} delay={index * 100} className="relative flex flex-col items-start lg:items-center lg:text-center">
                <span
                  className={`relative flex h-14 w-14 items-center justify-center rounded-full border ${
                    dark ? 'border-gold/50 bg-ink-soft text-gold' : 'border-bronze/40 bg-paper text-bronze'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <p className={`mt-6 text-xs tracking-[0.3em] uppercase ${dark ? 'text-gold' : 'text-bronze'}`}>
                  Step {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-2 font-display text-2xl">{title}</h3>
                <p className={`mt-3 text-sm leading-relaxed ${dark ? 'text-ivory/65' : 'text-stone'}`}>{text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
