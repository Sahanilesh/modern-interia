/**
 * The nine services the website showed before Phase 3F, used ONLY by the
 * seed script (npm run seed-services) to create the initial records.
 * After seeding, the database is the source of truth: edit services in the
 * admin dashboard, not here.
 *
 * Text is copied unchanged from the former client/src/data/services.js
 * (group -> category, summary -> shortDescription, scope -> features).
 * No prices, guarantees or certifications are stated on purpose.
 * Images are not included: the former photos were Unsplash placeholders,
 * and service photos are uploaded by the admin.
 *
 * The slugs must stay equal to the enquiry service values
 * (constants/enquiry.js); a test checks this.
 */
export const INITIAL_SERVICES = Object.freeze([
  {
    slug: 'home-interiors',
    title: 'Home Interiors',
    category: 'Residential',
    shortDescription: 'Complete interiors for apartments, villas and independent homes.',
    description:
      'We plan and build interiors for the whole home: living and dining areas, bedrooms, kitchens and storage. Every space is shaped around how your family actually lives. The result is a home that feels calm, organised and personal, using the space as well as possible.',
    features: [
      'Space planning and furniture layouts',
      'Living, dining and bedroom interiors',
      'Wardrobes, storage and TV units',
      'Lighting, finishes and décor coordination',
    ],
  },
  {
    slug: 'office-interiors',
    title: 'Office Interiors',
    category: 'Commercial',
    shortDescription: 'Workspaces that are efficient, comfortable and reflect your brand.',
    description:
      'Good offices help people focus and work together. We design and fit out workspaces of every size: open work areas, cabins, conference rooms, reception areas and pantries. Each layout balances productivity, comfort and a professional first impression.',
    features: [
      'Workstation and cabin layouts',
      'Reception and conference rooms',
      'Partitions, storage and pantry areas',
      'Lighting and cable management planning',
    ],
  },
  {
    slug: 'commercial-interiors',
    title: 'Commercial Interiors',
    category: 'Commercial',
    shortDescription: 'Interiors for retail, hospitality and customer-facing spaces.',
    description:
      'For shops, showrooms, cafés, restaurants and clinics, the interior is part of the customer experience. We create commercial spaces that draw people in, guide them comfortably and stand up to daily use, while staying true to your brand.',
    features: [
      'Retail stores and showrooms',
      'Cafés, restaurants and hospitality spaces',
      'Display units and branded features',
      'Durable, easy-to-maintain material selection',
    ],
  },
  {
    slug: 'custom-furniture',
    title: 'Custom Furniture',
    category: 'Craft',
    shortDescription: 'Made-to-measure furniture designed for your space.',
    description:
      'Off-the-shelf furniture rarely fits a space perfectly. We design and build furniture to your exact measurements and style: wardrobes, beds, storage units, study tables, shelving and more. That way every corner is used well and the whole home looks consistent.',
    features: [
      'Wardrobes, beds and storage units',
      'TV units, shelving and study tables',
      'Choice of laminates, veneers and finishes',
      'Designed to suit your room dimensions',
    ],
  },
  {
    slug: 'sliding-windows',
    title: 'Sliding Windows',
    category: 'Windows',
    shortDescription: 'Space-saving sliding windows and doors for homes and offices.',
    description:
      'Sliding windows and doors open without swinging into the room, which makes them ideal for compact spaces, balconies and large openings. We supply and install sliding systems that let in light and air while keeping your space clean and uncluttered.',
    features: [
      'Sliding windows for rooms and balconies',
      'Large sliding glass doors',
      'Options for mesh and glass types',
      'Measurement, supply and installation',
    ],
  },
  {
    slug: 'aluminium-windows',
    title: 'Aluminium Windows',
    category: 'Windows',
    shortDescription: 'Slim, durable aluminium window systems with a clean modern look.',
    description:
      'Aluminium frames are strong, slim and well suited to modern architecture, allowing larger glass areas and more daylight. We help you choose the right profile, finish and glass for your home or commercial building, and handle the installation.',
    features: [
      'Aluminium window and partition systems',
      'Choice of frame finishes and glass',
      'Suitable for residential and commercial buildings',
      'Measurement, supply and installation',
    ],
  },
  {
    slug: 'modular-kitchens',
    title: 'Modular Kitchens',
    category: 'Residential',
    shortDescription: 'Practical, beautiful kitchens planned around how you cook.',
    description:
      'A kitchen has to work hard every day. We plan modular kitchens around your cooking habits, appliances and storage needs, in straight, L-shaped, U-shaped or parallel layouts, with finishes that look good and are easy to clean.',
    features: [
      'Layout planning for your kitchen shape',
      'Cabinets, drawers and tall units',
      'Countertop, shutter and hardware selection',
      'Appliance and utility area planning',
    ],
  },
  {
    slug: 'false-ceilings',
    title: 'False Ceilings',
    category: 'Finishes',
    shortDescription: 'Ceiling designs that add character and hide services neatly.',
    description:
      'A well-designed false ceiling changes how a room feels. It defines zones, conceals wiring and ducts, and creates space for layered lighting. We design and install ceilings for homes, offices and commercial spaces in a range of styles.',
    features: [
      'Gypsum and POP ceiling designs',
      'Cove and concealed lighting provisions',
      'Concealing wiring, ducts and AC lines',
      'Designs for homes, offices and shops',
    ],
  },
  {
    slug: 'civil-renovation',
    title: 'Civil & Renovation Work',
    category: 'Construction',
    shortDescription: 'Structural and finishing work to renew existing spaces.',
    description:
      'Many projects begin with civil work. We handle renovation and civil tasks such as wall changes, flooring, tiling, plumbing and electrical coordination, and painting. That gives your new interiors a solid, well-finished base.',
    features: [
      'Wall modifications and masonry',
      'Flooring and tiling',
      'Plumbing and electrical coordination',
      'Plastering, painting and finishing',
    ],
  },
]);
