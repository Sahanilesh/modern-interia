import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FEATURED_PROJECTS as SAMPLE_FEATURED } from '../../data/projects.js';
import { fetchFeaturedProjects } from '../../services/projectService.js';
import InspirationNotice from '../common/InspirationNotice.jsx';
import Loader from '../common/Loader.jsx';
import Reveal from '../common/Reveal.jsx';
import SectionHeading from '../common/SectionHeading.jsx';
import ProjectCard, { toProjectCard } from '../projects/ProjectCard.jsx';

const LAYOUT = [
  { className: 'md:col-span-7', ratio: 7 / 6, sizes: '(min-width: 768px) 55vw, 100vw' },
  { className: 'md:col-span-5 md:mt-32', ratio: 4 / 5, sizes: '(min-width: 768px) 40vw, 100vw', delay: 120 },
  { className: 'md:col-span-5', ratio: 4 / 5, sizes: '(min-width: 768px) 40vw, 100vw' },
  { className: 'md:col-span-7 md:mt-24', ratio: 7 / 6, sizes: '(min-width: 768px) 55vw, 100vw', delay: 120 },
];

/**
 * Asymmetric, magazine-style grid of up to four featured projects.
 * Shows published featured projects from the API. If none are featured yet
 * (or the API is unreachable), it falls back to the clearly labelled
 * inspiration samples, so the homepage never shows an empty section.
 */
export default function FeaturedProjects() {
  const [state, setState] = useState({ status: 'loading', projects: [] });

  useEffect(() => {
    let cancelled = false;
    fetchFeaturedProjects(4)
      .then((items) => !cancelled && setState({ status: 'ready', projects: items.map(toProjectCard) }))
      .catch(() => !cancelled && setState({ status: 'ready', projects: [] }));
    return () => {
      cancelled = true;
    };
  }, []);

  const real = state.projects.length > 0;
  const projects = real ? state.projects : SAMPLE_FEATURED;

  return (
    <section className="section bg-paper" aria-labelledby="featured-title" aria-busy={state.status === 'loading'}>
      <div className="container-site">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            eyebrow={real ? 'Featured projects' : 'Portfolio preview'}
            title={<span id="featured-title">{real ? 'Recent work we’re proud of' : 'Spaces that inspire our work'}</span>}
            intro={
              real
                ? 'A selection of interiors designed and delivered by Modern Interia.'
                : 'A preview of the styles and spaces we design, from calm family homes to working offices.'
            }
          />
          <Link to="/projects" className="link-underline shrink-0 text-ink">
            View all projects <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {state.status === 'loading' ? (
          <Loader className="min-h-[28rem] justify-center" label="Loading projects" />
        ) : (
          <>
            {!real && <InspirationNotice className="mt-10 max-w-3xl" />}
            <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-12">
              {projects.slice(0, 4).map((project, i) => (
                <Reveal key={project.id} delay={LAYOUT[i].delay} className={LAYOUT[i].className}>
                  <ProjectCard project={project} ratio={LAYOUT[i].ratio} sizes={LAYOUT[i].sizes} />
                </Reveal>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
