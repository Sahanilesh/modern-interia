import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ErrorFallback from '../components/common/ErrorFallback.jsx';
import FilterBar from '../components/common/FilterBar.jsx';
import InspirationNotice from '../components/common/InspirationNotice.jsx';
import Loader from '../components/common/Loader.jsx';
import PageHero from '../components/common/PageHero.jsx';
import GalleryGrid from '../components/gallery/GalleryGrid.jsx';
import Lightbox from '../components/gallery/Lightbox.jsx';
import { GALLERY_FILTER_OPTIONS, getGalleryCategoryLabel } from '../config/galleryCategories.js';
import { GALLERY_ITEMS as SAMPLE_ITEMS } from '../data/gallery.js';
import { useCategoryFilter } from '../hooks/useCategoryFilter.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { getErrorMessage } from '../services/api.js';
import { fetchGallery } from '../services/galleryService.js';
import { cloudinaryImage, unsplash } from '../utils/images.js';

const HERO_IMAGE = unsplash('1616486338812-3dadae4b4ace', 'Neutral living room with a large sectional sofa');
const PAGE_SIZE = 12;

/** API item -> the shape GalleryGrid and Lightbox use. */
const toGalleryTile = (item) => ({
  id: item.id,
  caption: item.title,
  category: item.category,
  location: item.location,
  description: item.description,
  image: cloudinaryImage(item.image, item.title),
});

/**
 * Loads published gallery items for a category, page by page ("Load more").
 * `mode` is decided once from the unfiltered total:
 *   'gallery' - at least one image is published: show real images only
 *   'samples' - nothing published yet: show the labelled inspiration samples
 */
function usePublishedGallery(category) {
  const [mode, setMode] = useState({ status: 'loading', value: null, error: '' });
  const [list, setList] = useState({ status: 'idle', items: [], page: 0, total: 0, totalPages: 1, error: '' });
  const [reloadKey, setReloadKey] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setMode({ status: 'loading', value: null, error: '' });
    fetchGallery({ limit: 1 })
      .then(({ pagination }) => !cancelled && setMode({ status: 'ready', value: pagination.total > 0 ? 'gallery' : 'samples', error: '' }))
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
        const { items, pagination } = await fetchGallery({ page, limit: PAGE_SIZE, category });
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
    if (mode.value === 'gallery') loadPage(1);
  }, [mode.value, loadPage, reloadKey]);

  return {
    mode,
    list,
    loadMore: () => loadPage(list.page + 1),
    retry: () => setReloadKey((key) => key + 1),
    retryPage: () => loadPage(list.page === 0 ? 1 : list.page + 1),
  };
}

export default function GalleryPage() {
  usePageMeta({
    title: 'Gallery',
    description: 'A gallery of interiors for living rooms, bedrooms, kitchens, bathrooms, workspaces and commercial spaces.',
  });

  const { active, setActive, filtered, counts } = useCategoryFilter(SAMPLE_ITEMS, GALLERY_FILTER_OPTIONS);
  const { mode, list, loadMore, retry, retryPage } = usePublishedGallery(active);
  const showingSamples = mode.value === 'samples';
  const [openIndex, setOpenIndex] = useState(null);
  const close = useCallback(() => setOpenIndex(null), []);

  const realTiles = useMemo(() => list.items.map(toGalleryTile), [list.items]);
  const tiles = showingSamples ? filtered : realTiles;

  const changeCategory = (value) => {
    setOpenIndex(null);
    setActive(value);
  };

  // Hero: the stock photo only alongside the labelled samples. Once real images
  // exist, use the first real one (kept once, so filtering doesn't swap it).
  const [realHero, setRealHero] = useState(null);
  useEffect(() => {
    if (!realHero && realTiles[0]) setRealHero(realTiles[0].image);
  }, [realHero, realTiles]);
  const heroImage = showingSamples ? HERO_IMAGE : (realHero ?? undefined);
  const categoryText = active === 'all' ? 'images' : `images in ${getGalleryCategoryLabel(active)}`;

  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title={showingSamples ? 'A world of interior inspiration' : 'Our gallery'}
        description={
          showingSamples
            ? 'Browse ideas for every kind of space. Select any image to view it larger.'
            : 'Spaces we have designed and built. Select any image to view it larger.'
        }
        image={heroImage}
      />

      <section className="section bg-ivory" aria-labelledby="gallery-title" aria-busy={mode.status === 'loading' || list.status === 'loading'}>
        <div className="container-site">
          <h2 id="gallery-title" className="sr-only">
            Image gallery
          </h2>

          {mode.status === 'loading' && <Loader className="py-16" label="Loading gallery" />}

          {mode.status === 'error' && <ErrorFallback title="The gallery could not be loaded" message={mode.error} onRetry={retry} />}

          {showingSamples && (
            <>
              <InspirationNotice className="max-w-3xl">
                All images in this gallery are inspiration photographs from stock photography (Unsplash), not Modern Interia
                projects. Our own project photographs will be added soon.
              </InspirationNotice>
              <div className="mt-12">
                <FilterBar label="Filter gallery by category" options={GALLERY_FILTER_OPTIONS} value={active} onChange={changeCategory} counts={counts} />
              </div>
              <div className="mt-10">
                {filtered.length > 0 ? (
                  <GalleryGrid items={filtered} onOpen={setOpenIndex} />
                ) : (
                  <p className="text-stone">No items in this category yet.</p>
                )}
              </div>
            </>
          )}

          {mode.value === 'gallery' && (
            <>
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <FilterBar label="Filter gallery by category" options={GALLERY_FILTER_OPTIONS} value={active} onChange={changeCategory} />
                <p className="shrink-0 text-sm text-stone" aria-live="polite">
                  {list.status === 'ready' && `Showing ${list.items.length} of ${list.total} ${categoryText}`}
                </p>
              </div>

              {list.status === 'loading' && <Loader className="py-16" label="Loading gallery" />}
              {list.status === 'error' && <ErrorFallback title="The gallery could not be loaded" message={list.error} onRetry={retryPage} />}

              {(list.status === 'ready' || list.status === 'loading-more') &&
                (realTiles.length > 0 ? (
                  <>
                    <div className="mt-10">
                      <GalleryGrid items={realTiles} onOpen={setOpenIndex} sample={false} />
                    </div>
                    {list.error && (
                      <p role="alert" className="mt-10 text-center text-sm text-red-700">
                        {list.error}
                      </p>
                    )}
                    {list.page < list.totalPages && (
                      <div className="mt-16 flex justify-center">
                        <button type="button" onClick={loadMore} disabled={list.status === 'loading-more'} className="btn-outline">
                          {list.status === 'loading-more' ? 'Loading…' : `Load more images (${list.total - list.items.length} more)`}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="mt-10 border border-dashed border-taupe bg-paper px-6 py-14 text-center">
                    <p className="text-stone">No {categoryText} published yet.</p>
                    <button type="button" onClick={() => changeCategory('all')} className="btn-outline mt-6">
                      Show all images
                    </button>
                  </div>
                ))}
            </>
          )}
        </div>
      </section>

      <Lightbox
        items={tiles}
        index={openIndex}
        onClose={close}
        onNavigate={setOpenIndex}
        categoryLabel={getGalleryCategoryLabel}
        badgeLabel={showingSamples ? 'Inspiration image' : null}
      />
    </>
  );
}
