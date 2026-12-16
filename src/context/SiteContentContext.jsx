import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  DEFAULT_ABOUT_SECTIONS,
  DEFAULT_ANIMATION_SETTINGS,
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_BRANDING,
  DEFAULT_CONTACT_CMS,
  DEFAULT_FILMS_HERO,
  DEFAULT_HOME_SECTIONS,
  DEFAULT_LAYOUT_SETTINGS,
  DEFAULT_PORTFOLIO_HERO,
  DEFAULT_SEO_SETTINGS,
} from '../config/cmsDefaults.js';
import { publicAsset } from '../config/seo.js';
import { fetchPublicCmsBundle } from '../services/cmsService.js';

const INITIAL_CMS = {
  source: 'defaults',
  isPreviewMode: false,
  branding: DEFAULT_BRANDING,
  announcement: DEFAULT_ANNOUNCEMENT,
  layout: DEFAULT_LAYOUT_SETTINGS,
  animations: DEFAULT_ANIMATION_SETTINGS,
  seo: DEFAULT_SEO_SETTINGS,
  contact: DEFAULT_CONTACT_CMS,
  homeSections: DEFAULT_HOME_SECTIONS,
  aboutSections: DEFAULT_ABOUT_SECTIONS,
  portfolioHero: DEFAULT_PORTFOLIO_HERO,
  filmsHero: DEFAULT_FILMS_HERO,
};

const SiteContentContext = createContext({
  cms: INITIAL_CMS,
  refreshCms: () => {},
});

const SPEED_SCALE = {
  slow: '1.28',
  normal: '1',
  crisp: '0.76',
};

function applyDocumentRuntimeSettings(cms) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const anim = cms.animations || DEFAULT_ANIMATION_SETTINGS;

  root.setAttribute('data-anim-enabled', anim.enabled === false ? 'false' : 'true');
  root.setAttribute('data-anim-intensity', anim.intensity || 'balanced');
  root.setAttribute(
    'data-parallax-enabled',
    anim.parallaxEnabled === false ? 'false' : 'true'
  );
  root.setAttribute('data-anim-speed', anim.speed || 'normal');
  root.style.setProperty('--anim-speed-scale', SPEED_SCALE[anim.speed] || '1');

  const faviconHref = cms.branding?.faviconUrl?.trim();
  const iconEl = document.querySelector('link[rel="icon"]');
  if (iconEl) {
    iconEl.setAttribute(
      'href',
      faviconHref || publicAsset('/favicon.svg')
    );
  }
}

export function SiteContentProvider({ children }) {
  const [cms, setCms] = useState(INITIAL_CMS);

  const loadCms = useCallback(() => {
    let active = true;
    const isPreviewQuery =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('cms_preview') === '1';

    fetchPublicCmsBundle({ previewDrafts: isPreviewQuery })
      .then((bundle) => {
        if (!active || !bundle) return;
        setCms(bundle);
        applyDocumentRuntimeSettings(bundle);
      })
      .catch(() => {
        // Keep safe defaults
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyDocumentRuntimeSettings(cms);
  }, [cms]);

  useEffect(() => {
    return loadCms();
  }, [loadCms]);

  return (
    <SiteContentContext.Provider value={{ cms, refreshCms: loadCms }}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
