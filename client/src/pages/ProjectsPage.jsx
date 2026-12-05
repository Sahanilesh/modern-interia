import CtaBanner from '../components/common/CtaBanner.jsx';
import FilterBar from '../components/common/FilterBar.jsx';
import InspirationNotice from '../components/common/InspirationNotice.jsx';
import PageHero from '../components/common/PageHero.jsx';
import ProjectCard from '../components/projects/ProjectCard.jsx';
import { getCategoryLabel, PROJECT_CATEGORIES, PROJECTS } from '../data/projects.js';
import { useCategoryFilter } from '../hooks/useCategoryFilter.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { unsplash } from '../utils/images.js';

const HERO_IMAGE = unsplash('1600607687939-ce8a6c25118c', 'Open-plan living space with a timber feature wall');

export default function ProjectsPage() {
  usePageMeta({
    title: 'Projects',
    description:
      'Explore residential, commercial, kitchen, furniture, window and renovation interior inspiration from Modern Interia, Mumbai.',
  });

  const { active, setActive, filtered, counts } = useCategoryFilter(PROJECTS, PROJECT_CATEGORIES);

  return (
    <>
      <PageHero
        eyebrow="Portfolio"
        title="Projects & inspiration"
        description="Explore the kinds of spaces we design and build, from residential and commercial interiors to kitchens, furniture, windows and renovation."
        image={HERO_IMAGE}
      />

      <section className="section bg-ivory" aria-labelledby="projects-title">
        <div className="container-site">
          <h2 id="projects-title" className="sr-only">
            Project gallery
          </h2>
          <InspirationNotice className="max-w-3xl">
            Our portfolio is being photographed. Until then, the items below are <strong className="font-medium text-ink">inspiration and sample layouts</strong> from stock photography. They show styles we work in and are <strong className="font-medium text-ink">not</strong> completed Modern Interia projects.
          </InspirationNotice>

          <div className="mt-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <FilterBar
              label="Filter projects by category"
              options={PROJECT_CATEGORIES}
              value={active}
              onChange={setActive}
              counts={counts}
            />
            <p className="shrink-0 text-sm text-stone" aria-live="polite">
              Showing {filtered.length} {active === 'all' ? 'items' : getCategoryLabel(active).toLowerCase()}
            </p>
          </div>

          {filtered.length > 0 ? (
            <ul className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((project) => (
                <li key={project.id}>
                  <ProjectCard project={project} sizes="(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-14 text-stone">No items in this category yet.</p>
          )}
        </div>
      </section>

      <CtaBanner eyebrow="Your project" title="Let’s create something you’ll love" />
    </>
  );
}
