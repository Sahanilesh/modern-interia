import { createContext } from 'react';
import { DEFAULT_SETTINGS } from '../config/defaultSettings.js';

/** Website settings context (see SiteSettingsContext.jsx). Defaults work even without the provider. */
export const SiteSettingsContext = createContext({ settings: DEFAULT_SETTINGS, status: 'ready', reload: () => {} });
