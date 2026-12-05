import { useEffect } from 'react';
import { SITE } from '../config/site.js';

const DEFAULT_TITLE = `${SITE.name} | Interior Design & Contracting in ${SITE.city}`;
const DEFAULT_DESCRIPTION =
  'Modern Interia is a Mumbai-based interior design and contracting studio for homes, offices and commercial spaces.';

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

/**
 * Sets the document title, meta description and basic Open Graph tags for a page.
 *   usePageMeta({ title: 'About', description: '...' })
 */
export function usePageMeta({ title, description = DEFAULT_DESCRIPTION, noIndex = false } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE.name}` : DEFAULT_TITLE;
    document.title = fullTitle;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
  }, [title, description, noIndex]);
}
