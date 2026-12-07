import { unsplash } from '../utils/images.js';

/**
 * Default photos for the initial services (by slug), the same images the site
 * used before services moved to the dashboard. They are shown only while a
 * service has no uploaded photo; a photo uploaded in /admin/services always
 * takes their place. Services added later have no default (plain panel).
 * Sources and licence: IMAGE_CREDITS.md.
 */
export const DEFAULT_SERVICE_IMAGES = {
  'home-interiors': unsplash('1618221195710-dd6b41faaea6', 'Spacious living room with a grey sofa, wooden coffee table and large windows'),
  'office-interiors': unsplash('1497366811353-6870744d04b2', 'Open-plan office with long work tables, pendant lights and glass walls'),
  'commercial-interiors': unsplash('1517248135467-4c7edcad34c4', 'Restaurant interior with warm lighting, wooden tables and dark seating'),
  'custom-furniture': unsplash('1595428774223-ef52624120d2', 'Tall wooden storage cabinet with open shelves against a blush wall'),
  'sliding-windows': unsplash('1600573472550-8090b5e0745e', 'Floor-to-ceiling glass sliding doors opening towards a pool'),
  'aluminium-windows': unsplash('1497215728101-856f4ea42174', 'Bright workspace with floor-to-ceiling framed glass windows and indoor plants'),
  'modular-kitchens': unsplash('1600585152220-90363fe7e115', 'Modern kitchen with white cabinets, wooden accents and an island with bar stools'),
  'false-ceilings': unsplash('1598928506311-c55ded91a20c', 'Elegant living room with a coffered ceiling, built-in shelving and neutral furniture'),
  'civil-renovation': unsplash('1513467535987-fd81bc7d62f8', 'Worker cutting timber with a circular saw on a renovation site'),
};
