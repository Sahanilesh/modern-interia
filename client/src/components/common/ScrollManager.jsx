import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * On navigation: scrolls to the #hash target if there is one (e.g.
 * /services#modular-kitchens), otherwise back to the top of the page.
 */
export default function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      // Wait a frame so lazily loaded pages have rendered their sections.
      const id = decodeURIComponent(hash.slice(1));
      let attempts = 0;
      const tryScroll = () => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ block: 'start' });
        } else if (attempts < 20) {
          attempts += 1;
          window.setTimeout(tryScroll, 50);
        }
      };
      tryScroll();
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return null;
}
