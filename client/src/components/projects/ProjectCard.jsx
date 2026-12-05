import { getCategoryLabel } from '../../data/projects.js';
import ResponsiveImage from '../common/ResponsiveImage.jsx';
import SampleBadge from '../common/SampleBadge.jsx';

/**
 * A single portfolio item. Sample/inspiration items always show a visible
 * "Inspiration" badge and say so in their accessible description.
 */
export default function ProjectCard({ project, ratio = 4 / 5, sizes, className = '', headingLevel: Heading = 'h3' }) {
  return (
    <article className={`group ${className}`}>
      <div className="relative">
        <ResponsiveImage
          image={project.image}
          ratio={ratio}
          sizes={sizes}
          className="w-full"
          imgClassName="img-zoom"
        />
        {project.isSample && <SampleBadge label="Inspiration · Sample layout" className="absolute top-4 left-4" />}
      </div>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.68rem] font-medium tracking-[0.25em] text-bronze uppercase">{getCategoryLabel(project.category)}</p>
          <Heading className="mt-2 font-display text-2xl leading-tight sm:text-[1.7rem]">{project.title}</Heading>
          <p className="mt-2 text-sm leading-relaxed text-stone">{project.summary}</p>
          {project.isSample && (
            <p className="sr-only">This is an inspiration image, not a completed Modern Interia project.</p>
          )}
        </div>
      </div>
    </article>
  );
}
