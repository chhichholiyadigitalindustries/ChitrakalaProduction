import {
  DEFAULT_ABOUT_SECTIONS,
  DEFAULT_ANIMATION_SETTINGS,
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_BRANDING,
  DEFAULT_CONTACT_CMS,
  DEFAULT_DIRECTOR_SECTIONS,
  DEFAULT_FILMS_HERO,
  DEFAULT_HOME_SECTIONS,
  DEFAULT_LAYOUT_SETTINGS,
  DEFAULT_PORTFOLIO_HERO,
  DEFAULT_SEO_SETTINGS,
} from '../config/cmsDefaults.js';
import { cachedQuery } from '../lib/queryCache.js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseConfig.js';

function mergeSections(
  defaultSections,
  dbRows = [],
  useDraft = false,
  fallbackRows = []
) {
  const rowMap = new Map();
  (dbRows || []).forEach((row) => {
    rowMap.set(row.section_key, row);
  });

  const fallbackMap = new Map();
  (fallbackRows || []).forEach((row) => {
    const key = row.section_key || row.sectionKey;
    if (key) fallbackMap.set(key, row);
  });

  return defaultSections
    .map((def) => {
      const row = rowMap.get(def.sectionKey);
      if (!row) {
        if (!useDraft) {
          const fallbackRow = fallbackMap.get(def.sectionKey);
          if (
            fallbackRow &&
            (fallbackRow.is_visible === false ||
              fallbackRow.visible === false ||
              fallbackRow.is_published === false)
          ) {
            return { ...def, visible: false };
          }
        }
        return def;
      }

      const rawContent = useDraft
        ? row.draft_content && Object.keys(row.draft_content).length > 0
          ? row.draft_content
          : row.published_content
        : row.published_content;

      return {
        sectionKey: def.sectionKey,
        sectionLabel: row.section_label || def.sectionLabel,
        visible: useDraft
          ? typeof row.draft_visible === 'boolean'
            ? row.draft_visible
            : def.visible
          : typeof row.is_visible === 'boolean'
          ? row.is_visible
          : def.visible,
        order: useDraft
          ? typeof row.draft_order === 'number'
            ? row.draft_order
            : def.order
          : typeof row.display_order === 'number'
          ? row.display_order
          : def.order,
        content: {
          ...def.content,
          ...(rawContent || {}),
        },
      };
    })
    .sort((a, b) => a.order - b.order);
}

function buildDefaultCmsBundle(isPreviewMode = false) {
  return {
    source: 'defaults',
    isPreviewMode,
    branding: DEFAULT_BRANDING,
    announcement: DEFAULT_ANNOUNCEMENT,
    layout: DEFAULT_LAYOUT_SETTINGS,
    animations: DEFAULT_ANIMATION_SETTINGS,
    seo: DEFAULT_SEO_SETTINGS,
    contact: DEFAULT_CONTACT_CMS,
    homeSections: DEFAULT_HOME_SECTIONS,
    aboutSections: DEFAULT_ABOUT_SECTIONS,
    directorSections: DEFAULT_DIRECTOR_SECTIONS,
    portfolioHero: DEFAULT_PORTFOLIO_HERO,
    filmsHero: DEFAULT_FILMS_HERO,
  };
}

function mergeSettingsIntoBundle(settings = {}, pagesRows = [], sectionsRows = [], useDraft = false) {
  const base = buildDefaultCmsBundle(useDraft);

  // Merge legacy settings seamlessly with new structured keys
  const tagline = settings.studio_tagline?.text || base.branding.tagline;
  const branding = {
    ...base.branding,
    tagline,
    ...(settings.site_branding || {}),
  };

  const announcement = {
    ...base.announcement,
    ...(settings.site_announcement || {}),
  };

  const layout = {
    ...base.layout,
    ...(settings.site_layout || {}),
  };

  const animations = {
    ...base.animations,
    ...(settings.site_animations || {}),
  };

  const contact = {
    ...base.contact,
    ...(settings.public_contact || {}),
    ...(settings.social_links || {}),
    ...(useDraft && settings.cms_contact_draft
      ? settings.cms_contact_draft
      : settings.cms_contact_published || {}),
  };
  if (settings.public_contact?.whatsapp_number && !contact.whatsappNumber) {
    contact.whatsappNumber = settings.public_contact.whatsapp_number;
  }

  // Merge SEO defaults from website_settings and website_pages
  const pageMap = {};
  (pagesRows || []).forEach((p) => {
    pageMap[p.page_key] = p;
  });

  const seoPages = { ...base.seo.pages };
  const settingSeoPages = settings.site_seo?.pages || {};
  ['home', 'about', 'director', 'portfolio', 'films', 'blog', 'contact'].forEach((pk) => {
    const row = pageMap[pk];
    const rowTitle = useDraft ? row?.draft_seo_title || row?.seo_title : row?.seo_title;
    const rowDesc = useDraft
      ? row?.draft_seo_description || row?.seo_description
      : row?.seo_description;

    seoPages[pk] = {
      ...seoPages[pk],
      ...(settingSeoPages[pk] || {}),
      ...(rowTitle ? { title: rowTitle } : {}),
      ...(rowDesc ? { description: rowDesc } : {}),
    };
  });

  const seo = {
    ogImageUrl:
      (useDraft ? pageMap.home?.draft_og_image_url : pageMap.home?.og_image_url) ||
      settings.site_seo?.ogImageUrl ||
      base.seo.ogImageUrl,
    pages: seoPages,
  };

  // Merge sections from public_website_sections (or website_sections in admin preview) OR website_settings fallback
  const homeRows = (sectionsRows || []).filter((s) => s.page_key === 'home');
  const aboutRows = (sectionsRows || []).filter((s) => s.page_key === 'about');
  const directorRows = (sectionsRows || []).filter((s) => s.page_key === 'director');

  const savedHomeList = useDraft
    ? settings.cms_home_draft?.sections
    : settings.cms_home_published?.sections;

  let homeSections = mergeSections(
    base.homeSections,
    homeRows,
    useDraft,
    Array.isArray(savedHomeList) ? savedHomeList : []
  );
  const heroMediaSetting = settings.hero_media || {};
  if (homeRows.length === 0 && Object.keys(heroMediaSetting).length > 0) {
    homeSections = homeSections.map((sec) =>
      sec.sectionKey === 'hero'
        ? {
            ...sec,
            content: {
              ...sec.content,
              ...(heroMediaSetting.headline ? { titleLine1: heroMediaSetting.headline, titleItalic: '' } : {}),
              ...(heroMediaSetting.intro ? { lead: heroMediaSetting.intro } : {}),
              ...(heroMediaSetting.image_url ? { imageUrl: heroMediaSetting.image_url } : {}),
              ...(heroMediaSetting.alt ? { imageAlt: heroMediaSetting.alt } : {}),
              tagline: settings.studio_tagline?.text || sec.content.tagline,
            },
          }
        : sec
    );
  }

  if (homeRows.length === 0 && Array.isArray(savedHomeList) && savedHomeList.length > 0) {
    homeSections = mergeSections(base.homeSections, savedHomeList, useDraft);
  }

  const savedAboutList = useDraft
    ? settings.cms_about_draft?.sections
    : settings.cms_about_published?.sections;

  let aboutSections = mergeSections(
    base.aboutSections,
    aboutRows,
    useDraft,
    Array.isArray(savedAboutList) ? savedAboutList : []
  );
  if (aboutRows.length === 0 && Array.isArray(savedAboutList) && savedAboutList.length > 0) {
    aboutSections = mergeSections(base.aboutSections, savedAboutList, useDraft);
  } else if (aboutRows.length === 0 && settings.about_content) {
    aboutSections = aboutSections.map((sec) => {
      if (sec.sectionKey === 'about_vision') {
        return {
          ...sec,
          content: {
            ...sec.content,
            ...(settings.about_content.heading ? { title: settings.about_content.heading } : {}),
            ...(settings.about_content.philosophy ? { body1: settings.about_content.philosophy } : {}),
            ...(settings.about_content.storytelling_note ? { body2: settings.about_content.storytelling_note } : {}),
          },
        };
      }
      return sec;
    });
  }

  const savedDirectorList = useDraft
    ? settings.cms_director_draft?.sections
    : settings.cms_director_published?.sections;

  let directorSections = mergeSections(
    base.directorSections,
    directorRows,
    useDraft,
    Array.isArray(savedDirectorList) ? savedDirectorList : []
  );
  if (
    directorRows.length === 0 &&
    Array.isArray(savedDirectorList) &&
    savedDirectorList.length > 0
  ) {
    directorSections = mergeSections(base.directorSections, savedDirectorList, useDraft);
  }

  const portfolioPageData = useDraft
    ? pageMap.portfolio?.draft_data
    : pageMap.portfolio?.published_data;
  const filmsPageData = useDraft
    ? pageMap.films?.draft_data
    : pageMap.films?.published_data;

  return {
    source: 'supabase',
    isPreviewMode: useDraft,
    branding,
    announcement,
    layout,
    animations,
    seo,
    contact,
    homeSections,
    aboutSections,
    directorSections,
    portfolioHero: {
      ...base.portfolioHero,
      ...(portfolioPageData?.hero || {}),
    },
    filmsHero: {
      ...base.filmsHero,
      ...(filmsPageData?.hero || {}),
    },
  };
}

export async function fetchPublicCmsBundle({ previewDrafts = false } = {}) {
  if (!isSupabaseConfigured()) {
    return buildDefaultCmsBundle(false);
  }

  if (previewDrafts) {
    const supabase = await getSupabaseClient();
    if (!supabase) return buildDefaultCmsBundle(false);

    // Only allow draft preview if user holds an active verified admin session
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      const { fetchActiveAdminProfile } = await import('./authService.js');
      const adminCheck = await fetchActiveAdminProfile(session.user.id);

      if (adminCheck.authorized) {
        const [settingsRes, pagesRes, sectionsRes] = await Promise.all([
          supabase.from('website_settings').select('setting_key, setting_value'),
          supabase
            .from('website_pages')
            .select(
              'id, page_key, slug, title, seo_title, seo_description, og_image_url, draft_seo_title, draft_seo_description, draft_og_image_url, published_data, draft_data, is_published, has_unpublished_changes, updated_at'
            )
            .order('page_key', { ascending: true }),
          supabase
            .from('website_sections')
            .select(
              'id, page_key, section_key, section_label, published_content, draft_content, is_visible, draft_visible, display_order, draft_order, is_published, has_unpublished_changes, updated_at'
            )
            .order('page_key', { ascending: true })
            .order('display_order', { ascending: true }),
        ]);

        const settingsMap = {};
        (settingsRes.data || []).forEach((r) => {
          settingsMap[r.setting_key] = r.setting_value;
        });

        return mergeSettingsIntoBundle(
          settingsMap,
          pagesRes.error ? [] : pagesRes.data || [],
          sectionsRes.error ? [] : sectionsRes.data || [],
          true
        );
      }
    }
  }

  return cachedQuery('cms:public:bundle', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) return buildDefaultCmsBundle(false);

    const [settingsRes, pagesRes, sectionsRes] = await Promise.all([
      supabase.from('website_settings').select('setting_key, setting_value'),
      supabase
        .from('website_pages')
        .select(
          'id, page_key, slug, title, seo_title, seo_description, og_image_url, published_data, is_published, updated_at'
        )
        .eq('is_published', true)
        .order('page_key', { ascending: true }),
      supabase
        .from('website_sections')
        .select(
          'id, page_key, section_key, section_label, published_content, is_visible, display_order, updated_at'
        )
        .eq('is_published', true)
        .order('page_key', { ascending: true })
        .order('display_order', { ascending: true }),
    ]);

    const settingsMap = {};
    if (!settingsRes.error) {
      (settingsRes.data || []).forEach((r) => {
        settingsMap[r.setting_key] = r.setting_value;
      });
    }

    const pagesData = pagesRes.error ? [] : pagesRes.data || [];
    const sectionsData = sectionsRes.error ? [] : sectionsRes.data || [];

    return mergeSettingsIntoBundle(settingsMap, pagesData, sectionsData, false);
  });
}
