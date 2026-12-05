import { ClipboardList, Hammer, KeyRound, MessagesSquare, Palette } from 'lucide-react';

/**
 * Our PROPOSED way of working on a project (how we intend to work with each
 * client), not a record of past results.
 */
export const PROCESS_STEPS = [
  {
    title: 'Consultation',
    icon: MessagesSquare,
    text: 'We listen to your requirements, understand how you use the space and discuss your budget and timeline.',
  },
  {
    title: 'Planning',
    icon: ClipboardList,
    text: 'We visit and measure the site, then prepare layouts and define the scope of work.',
  },
  {
    title: 'Design & Materials',
    icon: Palette,
    text: 'Together we finalise the design direction and select finishes, materials and fittings.',
  },
  {
    title: 'Execution',
    icon: Hammer,
    text: 'Our team carries out the civil, carpentry and finishing work, keeping you updated as work progresses.',
  },
  {
    title: 'Final Handover',
    icon: KeyRound,
    text: 'We review every detail with you and hand over a finished, ready-to-use space.',
  },
];

/** Honest reasons to choose Modern Interia, based on what the business offers. */
export const VALUES = [
  {
    title: 'Design and execution under one roof',
    text: 'We handle both design and contracting, so you work with one team from first idea to finished space.',
  },
  {
    title: 'Homes and businesses',
    text: 'We take on residential and commercial interiors, from apartments and villas to offices, shops and cafés.',
  },
  {
    title: 'A complete scope of work',
    text: 'Civil work, false ceilings, windows, modular kitchens and custom furniture can all be planned together.',
  },
  {
    title: 'Function and beauty in balance',
    text: 'Every design decision considers everyday practicality as much as how the space looks and feels.',
  },
];
