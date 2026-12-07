import { useEffect } from 'react';
import { cloudinaryUrl } from '../utils/images.js';
import { useSiteSettings } from './useSiteSettings.js';

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!content) {
    element?.remove();
    return;
  }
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
 * Without a title, the default page title from the SEO settings is used;
 * without a description, the default description. The sharing (Open Graph)
 * image comes from the SEO settings when one is uploaded.
 */
export function usePageMeta({ title, description, noIndex = false } = {}) {
  const { settings } = useSiteSettings();
  const { businessName } = settings.business;
  const { defaultMetaTitle, defaultMetaDescription, ogImage } = settings.seo;
  const ogImageUrl = ogImage?.url ? cloudinaryUrl(ogImage.url, 'f_jpg,q_auto,c_fill,w_1200,h_630') : '';

  useEffect(() => {
    const fullTitle = title ? `${title} | ${businessName}` : defaultMetaTitle;
    const text = description || defaultMetaDescription;
    document.title = fullTitle;
    setMeta('name', 'description', text);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', text);
    setMeta('property', 'og:site_name', businessName);
    setMeta('property', 'og:image', ogImageUrl);
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
  }, [title, description, noIndex, businessName, defaultMetaTitle, defaultMetaDescription, ogImageUrl]);
}
