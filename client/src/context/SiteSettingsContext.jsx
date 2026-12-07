import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS } from '../config/defaultSettings.js';
import { fetchPublicSettings } from '../services/settingsService.js';
import { cloudinaryUrl } from '../utils/images.js';
import { SiteSettingsContext } from './siteSettingsContextValue.js';

/** Settings from the API laid over the built-in defaults, section by section. */
function mergeSettings(remote) {
  if (!remote) return DEFAULT_SETTINGS;
  return Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([section, defaults]) => {
      const values = remote[section] ?? {};
      const merged = { ...defaults };
      for (const [key, value] of Object.entries(values)) if (value !== undefined) merged[key] = value;
      return [section, merged];
    }),
  );
}

const DEFAULT_FAVICON = '/favicon.svg';

/** Points the browser tab icon at the uploaded favicon (or back to the built-in one). */
function useFavicon(favicon) {
  useEffect(() => {
    let link = document.head.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    if (favicon?.url) {
      link.type = 'image/png';
      link.href = cloudinaryUrl(favicon.url, 'f_png,c_fill,w_64,h_64');
    } else {
      link.type = 'image/svg+xml';
      link.href = DEFAULT_FAVICON;
    }
  }, [favicon?.url]);
}

/**
 * Loads the public website settings ONCE per visit and shares them with every
 * component (header, footer, pages, page titles). Until they arrive, and if the
 * request fails, the built-in defaults (the website's original content) are
 * used, so pages never wait for settings and contact links always work.
 * `reload()` fetches them again (used after the admin saves settings).
 */
export function SiteSettingsProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', remote: null });

  const load = useCallback(() => {
    let active = true;
    fetchPublicSettings().then(
      (remote) => active && setState({ status: 'ready', remote }),
      () => active && setState((prev) => ({ status: prev.remote ? 'ready' : 'error', remote: prev.remote })),
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  const settings = useMemo(() => mergeSettings(state.remote), [state.remote]);
  useFavicon(settings.branding.favicon);

  const value = useMemo(() => ({ settings, status: state.status, reload: load }), [settings, state.status, load]);
  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}
