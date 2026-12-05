import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FEATURED_PROJECTS } from '../../data/projects.js';
import InspirationNotice from '../common/InspirationNotice.jsx';
import Reveal from '../common/Reveal.jsx';
import SectionHeading from '../common/SectionHeading.jsx';
import ProjectCard from '../projects/ProjectCard.jsx';

/** Asymmetric, magazine-style grid of four featured (sample) projects. */
export default function FeaturedProjects() {
  const [first, second, third, fourth] = FEATURED_PROJECTS;

  return (
    <section className="section bg-paper" aria-labelledby="featured-title">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Portfolio preview"
            title={<span id="featured-title">Spaces that inspire our work</span>}
            intro="A preview of the styles and spaces we design, from calm family homes to working offices."
          />
          <Link to="/projects" className="link-underline shrink-0 text-ink">
            View all projects <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <InspirationNotice className="mt-10 max-w-3xl" />

        <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-12">
          {first && (
            <Reveal className="md:col-span-7">
              <ProjectCard project={first} ratio={7 / 6} sizes="(min-width: 768px) 55vw, 100vw" />
            </Reveal>
          )}
          {second && (
            <Reveal delay={120} className="md:col-span-5 md:mt-32">
              <ProjectCard project={second} ratio={4 / 5} sizes="(min-width: 768px) 40vw, 100vw" />
            </Reveal>
          )}
          {third && (
            <Reveal className="md:col-span-5">
              <ProjectCard project={third} ratio={4 / 5} sizes="(min-width: 768px) 40vw, 100vw" />
            </Reveal>
          )}
          {fourth && (
            <Reveal delay={120} className="md:col-span-7 md:mt-24">
              <ProjectCard project={fourth} ratio={7 / 6} sizes="(min-width: 768px) 55vw, 100vw" />
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
