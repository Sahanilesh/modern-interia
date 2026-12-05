import { useCallback, useEffect, useRef, useState } from 'react';
import CtaBanner from '../components/common/CtaBanner.jsx';
import ErrorFallback from '../components/common/ErrorFallback.jsx';
import FilterBar from '../components/common/FilterBar.jsx';
import InspirationNotice from '../components/common/InspirationNotice.jsx';
import Loader from '../components/common/Loader.jsx';
import PageHero from '../components/common/PageHero.jsx';
import ProjectCard, { toProjectCard } from '../components/projects/ProjectCard.jsx';
import { getProjectCategoryLabel, PROJECT_FILTER_OPTIONS } from '../config/projectCategories.js';
import { PROJECTS as SAMPLE_PROJECTS } from '../data/projects.js';
import { useCategoryFilter } from '../hooks/useCategoryFilter.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { getErrorMessage } from '../services/api.js';
import { fetchProjects } from '../services/projectService.js';
import { cloudinaryImage, unsplash } from '../utils/images.js';

const HERO_IMAGE = unsplash('1600607687939-ce8a6c25118c', 'Open-plan living space with a timber feature wall');
const PAGE_SIZE = 9;
const CARD_SIZES = '(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw';

/**
 * Loads published projects for a category, page by page ("Load more").
 * `mode` is decided once from the unfiltered total:
 *   'projects' - at least one project is published: show real projects only
 *   'samples'  - nothing published yet: show the labelled inspiration samples
 */
function usePublishedProjects(category) {
  const [mode, setMode] = useState({ status: 'loading', value: null, error: '' });
  const [list, setList] = useState({ status: 'idle', items: [], page: 0, total: 0, totalPages: 1, error: '' });
  const [reloadKey, setReloadKey] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setMode({ status: 'loading', value: null, error: '' });
    fetchProjects({ limit: 1 })
      .then(({ pagination }) => !cancelled && setMode({ status: 'ready', value: pagination.total > 0 ? 'projects' : 'samples', error: '' }))
      .catch((error) => !cancelled && setMode({ status: 'error', value: null, error: getErrorMessage(error) }));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadPage = useCallback(
    async (page) => {
      requestRef.current += 1;
      const requestId = requestRef.current;
      setList((previous) => ({ ...previous, status: page === 1 ? 'loading' : 'loading-more', error: '' }));
      try {
        const { items, pagination } = await fetchProjects({ page, limit: PAGE_SIZE, category });
        if (requestId !== requestRef.current) return;
        setList((previous) => ({
          status: 'ready',
          items: page === 1 ? items : [...previous.items, ...items],
          page: pagination.page,
          total: pagination.total,
          totalPages: pagination.totalPages,
          error: '',
        }));
      } catch (error) {
        if (requestId !== requestRef.current) return;
        setList((previous) => ({ ...previous, status: page === 1 ? 'error' : 'ready', error: getErrorMessage(error) }));
      }
    },
    [category],
  );

  useEffect(() => {
    if (mode.value === 'projects') loadPage(1);
  }, [mode.value, loadPage, reloadKey]);

  return {
    mode,
    list,
    loadMore: () => loadPage(list.page + 1),
    retry: () => setReloadKey((key) => key + 1),
    retryPage: () => loadPage(list.page === 0 ? 1 : list.page + 1),
  };
}

function SampleProjects({ filtered }) {
  return filtered.length > 0 ? (
    <ul className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map((project) => (
        <li key={project.id}>
          <ProjectCard project={project} sizes={CARD_SIZES} />
        </li>
      ))}
    </ul>
  ) : (
    <p className="mt-14 text-stone">No items in this category yet.</p>
  );
}

export default function ProjectsPage() {
  usePageMeta({
    title: 'Projects',
    description:
      'Explore residential, commercial, kitchen, furniture, window and renovation interior projects by Modern Interia, Mumbai.',
  });

  const { active, setActive, filtered, counts } = useCategoryFilter(SAMPLE_PROJECTS, PROJECT_FILTER_OPTIONS);
  const { mode, list, loadMore, retry, retryPage } = usePublishedProjects(active);
  const showingSamples = mode.value === 'samples';

  // Hero: the stock photo only alongside the labelled samples. Once real projects
  // exist, use the first real project's cover (kept once, so filtering doesn't swap it),
  // so an unlabelled stock photo is never presented as Modern Interia's work.
  const [realHero, setRealHero] = useState(null);
  const firstCover = list.items[0]?.coverImage;
  useEffect(() => {
    if (!realHero && firstCover) setRealHero(cloudinaryImage(firstCover, list.items[0].title));
  }, [realHero, firstCover, list.items]);
  const heroImage = showingSamples ? HERO_IMAGE : (realHero ?? undefined);
  const categoryText = active === 'all' ? 'projects' : `${getProjectCategoryLabel(active).toLowerCase()} projects`;

  return (
    <>
      <PageHero
        eyebrow="Portfolio"
        title={showingSamples ? 'Projects & inspiration' : 'Our projects'}
        description="Explore the kinds of spaces we design and build, from residential and commercial interiors to kitchens, furniture, windows and renovation."
        image={heroImage}
      />

      <section className="section bg-ivory" aria-labelledby="projects-title" aria-busy={mode.status === 'loading' || list.status === 'loading'}>
        <div className="container-site">
          <h2 id="projects-title" className="sr-only">
            Project gallery
          </h2>

          {mode.status === 'loading' && <Loader className="py-16" label="Loading projects" />}

          {mode.status === 'error' && (
            <ErrorFallback title="Projects could not be loaded" message={mode.error} onRetry={retry} />
          )}

          {showingSamples && (
            <>
              <InspirationNotice className="max-w-3xl">
                Our portfolio is being photographed. Until then, the items below are{' '}
                <strong className="font-medium text-ink">inspiration and sample layouts</strong> from stock photography.
                They show styles we work in and are <strong className="font-medium text-ink">not</strong> completed
                Modern Interia projects.
              </InspirationNotice>
              <div className="mt-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <FilterBar label="Filter projects by category" options={PROJECT_FILTER_OPTIONS} value={active} onChange={setActive} counts={counts} />
                <p className="shrink-0 text-sm text-stone" aria-live="polite">
                  Showing {filtered.length} {active === 'all' ? 'items' : getProjectCategoryLabel(active).toLowerCase()}
                </p>
              </div>
              <SampleProjects filtered={filtered} />
            </>
          )}

          {mode.value === 'projects' && (
            <>
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <FilterBar label="Filter projects by category" options={PROJECT_FILTER_OPTIONS} value={active} onChange={setActive} />
                <p className="shrink-0 text-sm text-stone" aria-live="polite">
                  {list.status === 'ready' && `Showing ${list.items.length} of ${list.total} ${categoryText}`}
                </p>
              </div>

              {list.status === 'loading' && <Loader className="py-16" label="Loading projects" />}
              {list.status === 'error' && (
                <ErrorFallback title="Projects could not be loaded" message={list.error} onRetry={retryPage} />
              )}

              {(list.status === 'ready' || list.status === 'loading-more') &&
                (list.items.length > 0 ? (
                  <>
                    <ul className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
                      {list.items.map((project) => (
                        <li key={project.id}>
                          <ProjectCard project={toProjectCard(project)} sizes={CARD_SIZES} />
                        </li>
                      ))}
                    </ul>
                    {list.error && (
                      <p role="alert" className="mt-10 text-center text-sm text-red-700">
                        {list.error}
                      </p>
                    )}
                    {list.page < list.totalPages && (
                      <div className="mt-16 flex justify-center">
                        <button type="button" onClick={loadMore} disabled={list.status === 'loading-more'} className="btn-outline">
                          {list.status === 'loading-more' ? 'Loading…' : `Load more projects (${list.total - list.items.length} more)`}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="mt-14 border border-dashed border-taupe bg-paper px-6 py-14 text-center">
                    <p className="text-stone">No {categoryText} published yet.</p>
                    <button type="button" onClick={() => setActive('all')} className="btn-outline mt-6">
                      Show all projects
                    </button>
                  </div>
                ))}
            </>
          )}
        </div>
      </section>

      <CtaBanner eyebrow="Your project" title="Let’s create something you’ll love" />
    </>
  );
}
