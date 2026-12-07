import { DAYS_OF_WEEK } from '../constants/settings.js';

/**
 * The website content and business details the site showed before Phase 3G,
 * when they were written in the code. Used to create the settings document the
 * first time (and as the fallback while it does not exist yet).
 *
 * Nothing here is invented: details the website never stated (street address,
 * postal code, alternate phone, social media pages, opening hours, years of
 * experience) are left empty, and business hours are hidden until the admin
 * fills them in.
 *
 * Must equal client/src/config/defaultSettings.js (a test checks this).
 */
export const DEFAULT_SETTINGS = Object.freeze({
  business: {
    businessName: 'Modern Interia',
    tagline: 'Transforming Spaces. Creating Experiences.',
    shortDescription: 'An interior design and contracting studio in Mumbai, creating spaces that are as practical as they are beautiful.',
    businessEmail: 'moderninteria2001@gmail.com',
    primaryPhone: '+91 99877 60654',
    whatsappNumber: '+91 99877 60654',
    alternatePhone: '',
    businessAddress: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    postalCode: '',
  },
  homepage: {
    heroHeading: 'Transforming Spaces.',
    heroSubheading: 'Creating Experiences.',
    heroDescription:
      'Modern Interia designs and builds refined interiors for homes, offices and commercial spaces. Every space is planned with care, crafted with precision and made to be lived in.',
    primaryButtonText: 'Explore Our Work',
    primaryButtonLink: '/projects',
    secondaryButtonText: 'Get a Free Consultation',
    secondaryButtonLink: '/contact',
    heroImage: null,
  },
  about: {
    aboutHeading: 'Design and contracting, brought together',
    aboutSubheading: 'Who we are',
    aboutDescription:
      'Modern Interia is an interior design and contracting business based in Mumbai, Maharashtra, India. We work with homeowners and businesses to plan, design and build interiors, from a single room to a complete space.\n\n' +
      'Our services cover the full journey of an interior project: civil and renovation work, false ceilings, sliding and aluminium windows, modular kitchens and custom furniture. Because design and execution sit with one team, ideas are carried through faithfully and coordination stays simple.',
    aboutImage: null,
    experienceText: '',
  },
  social: {
    instagramUrl: '',
    facebookUrl: '',
    linkedinUrl: '',
    youtubeUrl: '',
    pinterestUrl: '',
  },
  hours: {
    showOnWebsite: false,
    days: DAYS_OF_WEEK.map((day) => ({ day, isOpen: false, opensAt: '', closesAt: '', note: '' })),
  },
  footer: {
    footerDescription: 'Interior design and contracting for homes, offices and commercial spaces in Mumbai.',
    copyrightText: 'Modern Interia. All rights reserved.',
    footerCTAHeading: 'Let’s discuss your space',
    footerCTADescription:
      'Tell us about your home or business interior requirements. We’ll talk through your ideas, scope and budget, and suggest the right way forward.',
  },
  seo: {
    defaultMetaTitle: 'Modern Interia | Interior Design & Contracting in Mumbai',
    defaultMetaDescription:
      'Modern Interia is a Mumbai-based interior design and contracting studio for homes, offices and commercial spaces.',
    ogImage: null,
  },
  branding: {
    logo: null,
    favicon: null,
  },
});
