import { ExternalLink, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import BusinessHoursCard from '../../components/admin/settings/BusinessHoursCard.jsx';
import SettingsCard from '../../components/admin/settings/SettingsCard.jsx';
import {
  ABOUT_FIELDS,
  CONTACT_FIELDS,
  FOOTER_FIELDS,
  GENERAL_FIELDS,
  HOMEPAGE_FIELDS,
  SEO_FIELDS,
  SOCIAL_FIELDS,
} from '../../components/admin/settings/settingsFields.js';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { fetchAdminSettings } from '../../services/adminSettingsService.js';
import { getErrorMessage } from '../../services/api.js';

const TABS = [
  { key: 'general', label: 'General', preview: '/' },
  { key: 'homepage', label: 'Homepage', preview: '/' },
  { key: 'about', label: 'About', preview: '/about' },
  { key: 'contact', label: 'Contact & social', preview: '/contact' },
  { key: 'hours', label: 'Business hours', preview: '/contact' },
  { key: 'footer', label: 'Footer', preview: '/' },
  { key: 'seo', label: 'SEO', preview: '/' },
  { key: 'branding', label: 'Branding', preview: '/' },
];

/**
 * /admin/settings: business details and editable website content.
 * Each card saves only its own fields (one settings section), so saving one
 * card never changes another. The active tab is kept in the URL (?tab=about).
 */
export default function AdminSettingsPage() {
  usePageMeta({ title: 'Settings | Admin', noIndex: true });
  const { reload: reloadPublicSettings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === searchParams.get('tab')) ? searchParams.get('tab') : 'general';
  const [load, setLoad] = useState({ status: 'loading', settings: null, error: '' });
  const [dirtyCards, setDirtyCards] = useState({});
  const [pendingTab, setPendingTab] = useState(null);
  const tabRefs = useRef({});

  const fetchSettings = useCallback(() => {
    setLoad((prev) => ({ ...prev, status: 'loading', error: '' }));
    fetchAdminSettings().then(
      (settings) => setLoad({ status: 'ready', settings, error: '' }),
      (err) => setLoad({ status: 'error', settings: null, error: getErrorMessage(err, 'Settings could not be loaded.') }),
    );
  }, []);
  useEffect(() => fetchSettings(), [fetchSettings]);

  const anyDirty = Object.values(dirtyCards).some(Boolean);

  // Closing or reloading the tab with unsaved changes: the browser asks first.
  useEffect(() => {
    if (!anyDirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [anyDirty]);

  // One stable dirty-callback per card.
  const dirtyHandlers = useMemo(() => {
    const handlers = {};
    for (const key of ['general', 'contact', 'social', 'homepage', 'about', 'hours', 'footer', 'seo', 'branding']) {
      handlers[key] = (dirty) => setDirtyCards((prev) => (prev[key] === dirty ? prev : { ...prev, [key]: dirty }));
    }
    return handlers;
  }, []);

  const onSaved = useCallback(
    (settings) => {
      setLoad({ status: 'ready', settings, error: '' });
      reloadPublicSettings(); // header, footer and page titles in this browser update straight away
    },
    [reloadPublicSettings],
  );

  function goToTab(key) {
    if (key === tab) return;
    if (anyDirty) {
      setPendingTab(key);
      return;
    }
    setSearchParams(key === 'general' ? {} : { tab: key }, { replace: true });
  }

  function onTabKeyDown(event, index) {
    const moves = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: TABS.length - 1 - index };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = TABS[(index + moves[event.key] + TABS.length) % TABS.length];
    tabRefs.current[next.key]?.focus();
    goToTab(next.key);
  }

  if (load.status === 'loading' && !load.settings) {
    return (
      <>
        <AdminPageHeader eyebrow="Website" title="Settings" />
        <Loader className="mt-10 min-h-[20rem] justify-center" label="Loading settings" />
      </>
    );
  }
  if (load.status === 'error') {
    return (
      <>
        <AdminPageHeader eyebrow="Website" title="Settings" />
        <ErrorFallback title="Settings could not be loaded" message={load.error} onRetry={fetchSettings} className="mt-10 border border-sand bg-white py-12" />
      </>
    );
  }

  const s = load.settings;
  const current = TABS.find((t) => t.key === tab);
  const card = (props) => <SettingsCard values={s[props.section]} onSaved={onSaved} onDirty={dirtyHandlers[props.cardKey]} {...props} />;

  return (
    <>
      <AdminPageHeader
        eyebrow="Website"
        title="Settings"
        description="Business details and website content. Each card is saved separately; changes appear on the website straight away."
      >
        <button type="button" className="btn-outline min-h-11" onClick={fetchSettings} disabled={anyDirty} title={anyDirty ? 'Save or discard your changes first' : undefined}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reload
        </button>
      </AdminPageHeader>

      <div className="mt-8 -mx-4 overflow-x-auto border-b border-sand px-4 sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Settings sections" className="flex min-w-max gap-1">
          {TABS.map((t, index) => (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[t.key] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={t.key === tab}
              aria-controls="settings-panel"
              tabIndex={t.key === tab ? 0 : -1}
              onClick={() => goToTab(t.key)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={`min-h-11 border-b-2 px-3 text-xs tracking-[0.12em] whitespace-nowrap uppercase transition-colors ${
                t.key === tab ? 'border-bronze text-ink' : 'border-transparent text-stone hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div id="settings-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-8 space-y-8">
        <p className="text-sm text-stone">
          <Link to={current.preview} target="_blank" rel="noopener noreferrer" className="link-underline text-ink">
            View on the website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </Link>
        </p>

        {tab === 'general' &&
          card({ id: 'settings-general', cardKey: 'general', section: 'business', segment: 'business', title: 'Business information', fields: GENERAL_FIELDS })}

        {tab === 'homepage' &&
          card({
            id: 'settings-homepage',
            cardKey: 'homepage',
            section: 'homepage',
            segment: 'homepage',
            title: 'Homepage hero',
            description: 'The large section at the top of the homepage.',
            fields: HOMEPAGE_FIELDS,
            images: ['heroImage'],
            imageHints: { heroImage: 'Optional. Without one, the current stock photo is shown, labelled as an inspiration image. A wide landscape photo works best.' },
          })}

        {tab === 'about' &&
          card({
            id: 'settings-about',
            cardKey: 'about',
            section: 'about',
            segment: 'about',
            title: 'About page introduction',
            description: 'The “Who we are” section of the About page.',
            fields: ABOUT_FIELDS,
            images: ['aboutImage'],
            imageHints: { aboutImage: 'Optional. Without one, the current stock photo is shown, labelled as inspiration imagery. A portrait (4:5) photo works best.' },
            imagePreviewClass: { aboutImage: 'aspect-[4/5] w-full max-w-xs' },
          })}

        {tab === 'contact' && (
          <>
            {card({
              id: 'settings-contact',
              cardKey: 'contact',
              section: 'business',
              segment: 'business',
              title: 'Contact details',
              description: 'Used in the header, footer, Contact page and every call and WhatsApp button.',
              fields: CONTACT_FIELDS,
            })}
            {card({
              id: 'settings-social',
              cardKey: 'social',
              section: 'social',
              segment: 'social',
              title: 'Social media',
              description: 'Optional. Links are shown in the footer; empty ones are hidden.',
              fields: SOCIAL_FIELDS,
            })}
          </>
        )}

        {tab === 'hours' && <BusinessHoursCard values={s.hours} onSaved={onSaved} onDirty={dirtyHandlers.hours} />}

        {tab === 'footer' &&
          card({ id: 'settings-footer', cardKey: 'footer', section: 'footer', segment: 'footer', title: 'Footer and closing banner', fields: FOOTER_FIELDS })}

        {tab === 'seo' &&
          card({
            id: 'settings-seo',
            cardKey: 'seo',
            section: 'seo',
            segment: 'seo',
            title: 'Search engines and sharing',
            fields: SEO_FIELDS,
            images: ['ogImage'],
            imageHints: { ogImage: 'Optional. Shown when a page is shared on WhatsApp or social media. 1200 × 630 px works best.' },
            imagePreviewClass: { ogImage: 'aspect-[1200/630] w-full max-w-md' },
          })}

        {tab === 'branding' &&
          card({
            id: 'settings-branding',
            cardKey: 'branding',
            section: 'branding',
            segment: 'branding',
            title: 'Logo and favicon',
            description: 'Without a logo, the name wordmark is shown. The header is dark over the homepage photo and light elsewhere, so choose a logo that reads well on both (a transparent PNG or WebP is best).',
            images: ['logo', 'favicon'],
            imageHints: { favicon: 'The small icon in the browser tab. Square, at least 32 × 32 px (512 × 512 px is ideal).' },
            imagePreviewClass: { logo: 'h-32 w-full max-w-md', favicon: 'h-24 w-24' },
          })}
      </div>

      <ConfirmDialog
        open={Boolean(pendingTab)}
        title="Discard your changes?"
        confirmLabel="Discard changes"
        onCancel={() => setPendingTab(null)}
        onConfirm={() => {
          const next = pendingTab;
          setPendingTab(null);
          setDirtyCards({});
          setSearchParams(next === 'general' ? {} : { tab: next }, { replace: true });
        }}
      >
        You have unsaved changes on this tab. They will be lost if you continue.
      </ConfirmDialog>
    </>
  );
}
