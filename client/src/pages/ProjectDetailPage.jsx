import { ArrowLeft, Expand, MapPin } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import CtaBanner from '../components/common/CtaBanner.jsx';
import ErrorFallback from '../components/common/ErrorFallback.jsx';
import Loader from '../components/common/Loader.jsx';
import PageHero from '../components/common/PageHero.jsx';
import ResponsiveImage from '../components/common/ResponsiveImage.jsx';
import Lightbox from '../components/gallery/Lightbox.jsx';
import { getProjectCategoryLabel } from '../config/projectCategories.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { getErrorMessage } from '../services/api.js';
import { fetchProjectBySlug } from '../services/projectService.js';
import { cloudinaryImage } from '../utils/images.js';

function NotFoundPanel() {
  return (
    <section className="on-dark flex min-h-[70svh] items-center bg-ink text-ivory">
      <div className="container-site pt-32 pb-20 text-center">
        <p className="eyebrow eyebrow-light justify-center">Portfolio</p>
        <h1 className="heading-md mt-5 sm:text-5xl">Project not found</h1>
        <p className="mx-auto mt-5 max-w-md text-ivory/65">This project doesn’t exist or is no longer published.</p>
        <Link to="/projects" className="btn-gold mt-10">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All projects
        </Link>
      </div>
    </section>
  );
}

/** /projects/:slug: a single published project with its photo gallery. */
export default function ProjectDetailPage() {
  const { slug } = useParams();
  const [state, setState] = useState({ status: 'loading', project: null, error: '' });
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const load = useCallback(() => {
    let cancelled = false;
    setState({ status: 'loading', project: null, error: '' });
    fetchProjectBySlug(slug)
      .then((project) => !cancelled && setState({ status: 'ready', project, error: '' }))
      .catch((error) => {
        if (cancelled) return;
        const notFound = error?.response?.status === 404 || error?.response?.status === 400;
        setState({ status: notFound ? 'not-found' : 'error', project: null, error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => load(), [load]);

  const project = state.project;
  usePageMeta({
    title: project ? project.title : state.status === 'not-found' ? 'Project not found' : 'Project',
    description: project?.shortDescription,
    noIndex: state.status === 'not-found',
  });

  if (state.status === 'loading') {
    return (
      <div className="bg-ink pt-40 pb-24">
        <Loader fullScreen label="Loading project" />
      </div>
    );
  }
  if (state.status === 'not-found') return <NotFoundPanel />;
  if (state.status === 'error') {
    return (
      <div className="pt-32">
        <ErrorFallback title="This project could not be loaded" message={state.error} onRetry={load} />
      </div>
    );
  }

  const category = getProjectCategoryLabel(project.category);
  const photos = [project.coverImage, ...project.images].filter(Boolean).map((image, i) => ({
    id: `project-photo-${i}`,
    image: cloudinaryImage(image, `${project.title}, photo ${i + 1}`),
    caption: image.alt || project.title,
    category: project.category,
  }));
  const paragraphs = (project.description || '').split(/\n{2,}/).filter((p) => p.trim());

  return (
    <>
      <PageHero eyebrow={category} title={project.title} description={project.shortDescription} image={photos[0]?.image} />

      <section className="section bg-ivory" aria-labelledby="project-about-title">
        <div className="container-site grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/projects" className="link-underline text-ink">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All projects
            </Link>
            <dl className="mt-10 divide-y divide-sand border-y border-sand text-sm">
              <div className="flex justify-between gap-4 py-4">
                <dt className="text-stone">Category</dt>
                <dd className="text-ink">{category}</dd>
              </div>
              {project.location && (
                <div className="flex justify-between gap-4 py-4">
                  <dt className="text-stone">Location</dt>
                  <dd className="flex items-center gap-1.5 text-right text-ink">
                    <MapPin className="h-3.5 w-3.5 text-bronze" aria-hidden="true" />
                    {project.location}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 py-4">
                <dt className="text-stone">Photos</dt>
                <dd className="text-ink">{photos.length}</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-8">
            <h2 id="project-about-title" className="heading-md">
              About this project
            </h2>
            {paragraphs.length > 0 ? (
              <div className="mt-6 space-y-5 text-base leading-relaxed text-stone sm:text-lg">
                {paragraphs.map((paragraph, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : (
              <p className="lead mt-6">{project.shortDescription}</p>
            )}
          </div>
        </div>
      </section>

      {photos.length > 0 && (
        <section className="bg-paper py-20 sm:py-24 lg:py-28" aria-labelledby="project-photos-title">
          <div className="container-site">
            <h2 id="project-photos-title" className="heading-md">
              Project photos
            </h2>
            <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {photos.map((photo, i) => (
                <li key={photo.id} className={i === 0 && photos.length > 2 ? 'col-span-2' : ''}>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(i)}
                    className="group relative block w-full text-left"
                    aria-label={`View photo ${i + 1} of ${photos.length}: ${photo.image.alt}`}
                  >
                    <ResponsiveImage
                      image={photo.image}
                      ratio={i === 0 && photos.length > 2 ? 16 / 9 : 4 / 3}
                      sizes={i === 0 ? '(min-width: 1024px) 66vw, 100vw' : '(min-width: 1024px) 31vw, 50vw'}
                      className="w-full"
                      imgClassName="img-zoom"
                    />
                    <span className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center bg-ivory/90 text-ink opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Expand className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <Lightbox
        items={photos}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
        categoryLabel={getProjectCategoryLabel}
        badgeLabel={null}
      />

      <CtaBanner eyebrow="Your project" title="Planning something similar?" />
    </>
  );
}
