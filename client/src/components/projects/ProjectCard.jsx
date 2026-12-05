import { MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getProjectCategoryLabel } from '../../config/projectCategories.js';
import { cloudinaryImage } from '../../utils/images.js';
import ResponsiveImage from '../common/ResponsiveImage.jsx';
import SampleBadge from '../common/SampleBadge.jsx';

/** Maps a published project from the API onto the card's shape. Real projects are never samples. */
export function toProjectCard(project) {
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    summary: project.shortDescription,
    location: project.location,
    image: cloudinaryImage(project.coverImage, project.title),
    href: `/projects/${project.slug}`,
    isSample: false,
  };
}

/**
 * A single portfolio item.
 * - Sample/inspiration items always show a visible "Inspiration" badge and say
 *   so in their accessible description. They do not link anywhere.
 * - Real projects (with `href`) link to their detail page; the whole card is clickable.
 */
export default function ProjectCard({ project, ratio = 4 / 5, sizes, className = '', headingLevel: Heading = 'h3' }) {
  const linked = Boolean(project.href);

  return (
    <article className={`group relative ${className}`}>
      <div className="relative">
        {project.image ? (
          <ResponsiveImage image={project.image} ratio={ratio} sizes={sizes} className="w-full" imgClassName="img-zoom" />
        ) : (
          <div aria-hidden="true" className="w-full bg-sand" style={{ aspectRatio: ratio }} />
        )}
        {project.isSample && <SampleBadge label="Inspiration · Sample layout" className="absolute top-4 left-4" />}
      </div>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.68rem] font-medium tracking-[0.25em] text-bronze uppercase">
            {getProjectCategoryLabel(project.category)}
          </p>
          <Heading className="mt-2 font-display text-2xl leading-tight sm:text-[1.7rem]">
            {linked ? (
              <Link
                to={project.href}
                className="transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-bronze"
              >
                {project.title}
              </Link>
            ) : (
              project.title
            )}
          </Heading>
          <p className="mt-2 text-sm leading-relaxed text-stone">{project.summary}</p>
          {project.location && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-stone">
              <MapPin className="h-3.5 w-3.5 text-bronze" aria-hidden="true" />
              {project.location}
            </p>
          )}
          {project.isSample && (
            <p className="sr-only">This is an inspiration image, not a completed Modern Interia project.</p>
          )}
        </div>
      </div>
    </article>
  );
}
