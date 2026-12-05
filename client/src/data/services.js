import { unsplash } from '../utils/images.js';

/**
 * The nine services offered by Modern Interia.
 * `slug` is used for page anchors (/services#modular-kitchens) and to
 * pre-select the service on the contact form (/contact?service=modular-kitchens).
 * No pricing or guarantees are stated anywhere on purpose.
 */
export const SERVICES = [
  {
    slug: 'home-interiors',
    title: 'Home Interiors',
    group: 'Residential',
    summary: 'Complete interiors for apartments, villas and independent homes.',
    description:
      'We plan and build interiors for the whole home: living and dining areas, bedrooms, kitchens and storage. Every space is shaped around how your family actually lives. The result is a home that feels calm, organised and personal, using the space as well as possible.',
    scope: [
      'Space planning and furniture layouts',
      'Living, dining and bedroom interiors',
      'Wardrobes, storage and TV units',
      'Lighting, finishes and décor coordination',
    ],
    image: unsplash('1618221195710-dd6b41faaea6', 'Spacious living room with a grey sofa, wooden coffee table and large windows'),
  },
  {
    slug: 'office-interiors',
    title: 'Office Interiors',
    group: 'Commercial',
    summary: 'Workspaces that are efficient, comfortable and reflect your brand.',
    description:
      'Good offices help people focus and work together. We design and fit out workspaces of every size: open work areas, cabins, conference rooms, reception areas and pantries. Each layout balances productivity, comfort and a professional first impression.',
    scope: [
      'Workstation and cabin layouts',
      'Reception and conference rooms',
      'Partitions, storage and pantry areas',
      'Lighting and cable management planning',
    ],
    image: unsplash('1497366811353-6870744d04b2', 'Open-plan office with long work tables, pendant lights and glass walls'),
  },
  {
    slug: 'commercial-interiors',
    title: 'Commercial Interiors',
    group: 'Commercial',
    summary: 'Interiors for retail, hospitality and customer-facing spaces.',
    description:
      'For shops, showrooms, cafés, restaurants and clinics, the interior is part of the customer experience. We create commercial spaces that draw people in, guide them comfortably and stand up to daily use, while staying true to your brand.',
    scope: [
      'Retail stores and showrooms',
      'Cafés, restaurants and hospitality spaces',
      'Display units and branded features',
      'Durable, easy-to-maintain material selection',
    ],
    image: unsplash('1517248135467-4c7edcad34c4', 'Restaurant interior with warm lighting, wooden tables and dark seating'),
  },
  {
    slug: 'custom-furniture',
    title: 'Custom Furniture',
    group: 'Craft',
    summary: 'Made-to-measure furniture designed for your space.',
    description:
      'Off-the-shelf furniture rarely fits a space perfectly. We design and build furniture to your exact measurements and style: wardrobes, beds, storage units, study tables, shelving and more. That way every corner is used well and the whole home looks consistent.',
    scope: [
      'Wardrobes, beds and storage units',
      'TV units, shelving and study tables',
      'Choice of laminates, veneers and finishes',
      'Designed to suit your room dimensions',
    ],
    image: unsplash('1595428774223-ef52624120d2', 'Tall wooden storage cabinet with open shelves against a blush wall'),
  },
  {
    slug: 'sliding-windows',
    title: 'Sliding Windows',
    group: 'Windows',
    summary: 'Space-saving sliding windows and doors for homes and offices.',
    description:
      'Sliding windows and doors open without swinging into the room, which makes them ideal for compact spaces, balconies and large openings. We supply and install sliding systems that let in light and air while keeping your space clean and uncluttered.',
    scope: [
      'Sliding windows for rooms and balconies',
      'Large sliding glass doors',
      'Options for mesh and glass types',
      'Measurement, supply and installation',
    ],
    image: unsplash('1600573472550-8090b5e0745e', 'Floor-to-ceiling glass sliding doors opening towards a pool'),
  },
  {
    slug: 'aluminium-windows',
    title: 'Aluminium Windows',
    group: 'Windows',
    summary: 'Slim, durable aluminium window systems with a clean modern look.',
    description:
      'Aluminium frames are strong, slim and well suited to modern architecture, allowing larger glass areas and more daylight. We help you choose the right profile, finish and glass for your home or commercial building, and handle the installation.',
    scope: [
      'Aluminium window and partition systems',
      'Choice of frame finishes and glass',
      'Suitable for residential and commercial buildings',
      'Measurement, supply and installation',
    ],
    image: unsplash('1497215728101-856f4ea42174', 'Bright workspace with floor-to-ceiling framed glass windows and indoor plants'),
  },
  {
    slug: 'modular-kitchens',
    title: 'Modular Kitchens',
    group: 'Residential',
    summary: 'Practical, beautiful kitchens planned around how you cook.',
    description:
      'A kitchen has to work hard every day. We plan modular kitchens around your cooking habits, appliances and storage needs, in straight, L-shaped, U-shaped or parallel layouts, with finishes that look good and are easy to clean.',
    scope: [
      'Layout planning for your kitchen shape',
      'Cabinets, drawers and tall units',
      'Countertop, shutter and hardware selection',
      'Appliance and utility area planning',
    ],
    image: unsplash('1600585152220-90363fe7e115', 'Modern kitchen with white cabinets, wooden accents and an island with bar stools'),
  },
  {
    slug: 'false-ceilings',
    title: 'False Ceilings',
    group: 'Finishes',
    summary: 'Ceiling designs that add character and hide services neatly.',
    description:
      'A well-designed false ceiling changes how a room feels. It defines zones, conceals wiring and ducts, and creates space for layered lighting. We design and install ceilings for homes, offices and commercial spaces in a range of styles.',
    scope: [
      'Gypsum and POP ceiling designs',
      'Cove and concealed lighting provisions',
      'Concealing wiring, ducts and AC lines',
      'Designs for homes, offices and shops',
    ],
    image: unsplash('1598928506311-c55ded91a20c', 'Elegant living room with a coffered ceiling, built-in shelving and neutral furniture'),
  },
  {
    slug: 'civil-renovation',
    title: 'Civil & Renovation Work',
    group: 'Construction',
    summary: 'Structural and finishing work to renew existing spaces.',
    description:
      'Many projects begin with civil work. We handle renovation and civil tasks such as wall changes, flooring, tiling, plumbing and electrical coordination, and painting. That gives your new interiors a solid, well-finished base.',
    scope: [
      'Wall modifications and masonry',
      'Flooring and tiling',
      'Plumbing and electrical coordination',
      'Plastering, painting and finishing',
    ],
    image: unsplash('1513467535987-fd81bc7d62f8', 'Worker cutting timber with a circular saw on a renovation site'),
  },
];

export const getServiceBySlug = (slug) => SERVICES.find((service) => service.slug === slug);
