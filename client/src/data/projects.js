import { unsplash } from '../utils/images.js';

/**
 * PROJECT DATA (placeholder).
 *
 * IMPORTANT: every entry below is INSPIRATION / SAMPLE content using stock
 * photography. None of these are completed Modern Interia projects, and the UI
 * labels them clearly. In a later phase this array will be replaced by data
 * loaded from MongoDB (GET /api/projects) and managed from the admin dashboard.
 * The field names are chosen to map 1:1 onto that future Project model.
 */
export const PROJECT_CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'furniture', label: 'Furniture' },
  { value: 'windows', label: 'Windows' },
  { value: 'renovation', label: 'Renovation' },
];

export const getCategoryLabel = (value) =>
  PROJECT_CATEGORIES.find((category) => category.value === value)?.label ?? value;

export const PROJECTS = [
  {
    id: 'sample-warm-contemporary-living',
    title: 'Warm Contemporary Living',
    category: 'residential',
    summary: 'An open living area with soft neutrals, natural wood and generous daylight.',
    image: unsplash('1618221195710-dd6b41faaea6', 'Open living room with a grey sofa, leather poufs and tall windows'),
    isSample: true,
    featured: true,
  },
  {
    id: 'sample-collaborative-workspace',
    title: 'Collaborative Workspace',
    category: 'commercial',
    summary: 'An open-plan office with shared tables, glass walls and industrial details.',
    image: unsplash('1497366811353-6870744d04b2', 'Open-plan office with long tables and glass walls'),
    isSample: true,
    featured: true,
  },
  {
    id: 'sample-island-kitchen',
    title: 'Wood & White Island Kitchen',
    category: 'kitchen',
    summary: 'A modular kitchen with a central island, warm timber and clean white surfaces.',
    image: unsplash('1600585152220-90363fe7e115', 'Kitchen with white island, wooden cabinetry and bar stools'),
    isSample: true,
    featured: true,
  },
  {
    id: 'sample-serene-bedroom',
    title: 'Serene Master Bedroom',
    category: 'residential',
    summary: 'A restful bedroom with an upholstered headboard and layered textures.',
    image: unsplash('1616594039964-ae9021a400a0', 'Bedroom with an upholstered bed, dark accent wall and statement pendant'),
    isSample: true,
    featured: true,
  },
  {
    id: 'sample-restaurant-interior',
    title: 'Restaurant Dining Hall',
    category: 'commercial',
    summary: 'A hospitality interior with warm lighting and a strong material palette.',
    image: unsplash('1517248135467-4c7edcad34c4', 'Restaurant interior with warm lighting and wooden tables'),
    isSample: true,
    featured: false,
  },
  {
    id: 'sample-grey-l-kitchen',
    title: 'Charcoal L-Shaped Kitchen',
    category: 'kitchen',
    summary: 'An L-shaped modular kitchen with charcoal shutters and open shelving.',
    image: unsplash('1600489000022-c2086d79f9d4', 'L-shaped kitchen with dark grey cabinets and white tiled walls'),
    isSample: true,
    featured: false,
  },
  {
    id: 'sample-bespoke-sideboard',
    title: 'Bespoke Sideboard & Mirror',
    category: 'furniture',
    summary: 'A custom sideboard paired with a round mirror for an entrance foyer.',
    image: unsplash('1618219908412-a29a1bb7b86e', 'Cane-front sideboard with a round mirror, pendant lamp and plants'),
    isSample: true,
    featured: false,
  },
  {
    id: 'sample-floating-shelves',
    title: 'Floating Wall Shelving',
    category: 'furniture',
    summary: 'Made-to-measure floating shelves and a wall-mounted media unit.',
    image: unsplash('1594026112284-02bb6f3352fe', 'Wall-mounted wooden shelves and media unit on a warm white wall'),
    isSample: true,
    featured: false,
  },
  {
    id: 'sample-sliding-glass',
    title: 'Sliding Glass Doors',
    category: 'windows',
    summary: 'Full-height sliding glazing that connects the interior with the outdoors.',
    image: unsplash('1600573472550-8090b5e0745e', 'Full-height sliding glass doors opening onto a pool deck'),
    isSample: true,
    featured: false,
  },
  {
    id: 'sample-arched-windows',
    title: 'Arched Window Living Room',
    category: 'windows',
    summary: 'Black-framed arched windows bringing light and character to a living room.',
    image: unsplash('1600210491892-03d54c0aaf87', 'Living room with black-framed arched windows and a fireplace'),
    isSample: true,
    featured: false,
  },
  {
    id: 'sample-renovation-prep',
    title: 'Renovation in Progress',
    category: 'renovation',
    summary: 'Site carpentry and preparation work ahead of new interior finishes.',
    image: unsplash('1513467535987-fd81bc7d62f8', 'Worker cutting timber with a circular saw on site'),
    isSample: true,
    featured: false,
  },
  {
    id: 'sample-refreshed-room',
    title: 'Refreshed Empty Room',
    category: 'renovation',
    summary: 'A room after wall finishing and flooring, ready for furnishing.',
    image: unsplash('1581858726788-75bc0f6a952d', 'Freshly finished empty room with light walls and wooden floor'),
    isSample: true,
    featured: false,
  },
];

export const FEATURED_PROJECTS = PROJECTS.filter((project) => project.featured);
