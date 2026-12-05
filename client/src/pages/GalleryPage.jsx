import { useCallback, useState } from 'react';
import FilterBar from '../components/common/FilterBar.jsx';
import InspirationNotice from '../components/common/InspirationNotice.jsx';
import PageHero from '../components/common/PageHero.jsx';
import GalleryGrid from '../components/gallery/GalleryGrid.jsx';
import Lightbox from '../components/gallery/Lightbox.jsx';
import { GALLERY_CATEGORIES, GALLERY_ITEMS } from '../data/gallery.js';
import { useCategoryFilter } from '../hooks/useCategoryFilter.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { unsplash } from '../utils/images.js';

const HERO_IMAGE = unsplash('1616486338812-3dadae4b4ace', 'Neutral living room with a large sectional sofa');
const categoryLabel = (value) => GALLERY_CATEGORIES.find((c) => c.value === value)?.label ?? value;

export default function GalleryPage() {
  usePageMeta({
    title: 'Gallery',
    description: 'A gallery of interior inspiration for living rooms, bedrooms, kitchens, bathrooms, workspaces and commercial spaces.',
  });

  const { active, setActive, filtered, counts } = useCategoryFilter(GALLERY_ITEMS, GALLERY_CATEGORIES);
  const [openIndex, setOpenIndex] = useState(null);
  const close = useCallback(() => setOpenIndex(null), []);

  const changeCategory = (value) => {
    setOpenIndex(null);
    setActive(value);
  };

  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title="A world of interior inspiration"
        description="Browse ideas for every kind of space. Select any image to view it larger."
        image={HERO_IMAGE}
      />

      <section className="section bg-ivory" aria-labelledby="gallery-title">
        <div className="container-site">
          <h2 id="gallery-title" className="sr-only">
            Image gallery
          </h2>
          <InspirationNotice className="max-w-3xl">
            All images in this gallery are inspiration photographs from stock photography (Unsplash), not Modern Interia
            projects. Our own project photographs will be added soon.
          </InspirationNotice>

          <div className="mt-12">
            <FilterBar
              label="Filter gallery by category"
              options={GALLERY_CATEGORIES}
              value={active}
              onChange={changeCategory}
              counts={counts}
            />
          </div>

          <div className="mt-10">
            <GalleryGrid items={filtered} onOpen={setOpenIndex} />
          </div>
        </div>
      </section>

      <Lightbox
        items={filtered}
        index={openIndex}
        onClose={close}
        onNavigate={setOpenIndex}
        categoryLabel={categoryLabel}
      />
    </>
  );
}
