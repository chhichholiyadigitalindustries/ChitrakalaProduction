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
} from '../../config/cmsDefaults.js';
import { clearPublicQueryCache } from '../../lib/queryCache.js';
import { supabase } from '../../lib/supabaseClient.js';
import { requireAuthenticatedAdminSession } from './adminDashboardService.js';

function mergeAdminSections(defaults, dbRows = [], fallbackList = []) {
  const rowMap = new Map();
  (dbRows || []).forEach((r) => rowMap.set(r.section_key, r));

  const fallbackMap = new Map();
  (fallbackList || []).forEach((r) => fallbackMap.set(r.section_key || r.sectionKey, r));

  return defaults
    .map((def) => {
      const db = rowMap.get(def.sectionKey);
      const fb = fallbackMap.get(def.sectionKey);
      const source = db || fb;
      if (!source) {
        return {
          ...def,
          hasUnpublishedChanges: false,
          publishedContent: def.content,
          publishedVisible: def.visible,
          publishedOrder: def.order,
        };
      }

      const draftContent =
        source.draft_content && Object.keys(source.draft_content).length > 0
          ? source.draft_content
          : source.published_content && Object.keys(source.published_content).length > 0
          ? source.published_content
          : source.content || {};

      const pubContent =
        source.published_content && Object.keys(source.published_content).length > 0
          ? source.published_content
          : def.content;

      return {
        sectionKey: def.sectionKey,
        sectionLabel: source.section_label || def.sectionLabel,
        visible:
          typeof source.draft_visible === 'boolean'
            ? source.draft_visible
            : typeof source.visible === 'boolean'
            ? source.visible
            : def.visible,
        order:
          typeof source.draft_order === 'number'
            ? source.draft_order
            : typeof source.order === 'number'
            ? source.order
            : def.order,
        content: {
          ...def.content,
          ...draftContent,
        },
        publishedContent: {
          ...def.content,
          ...pubContent,
        },
        publishedVisible:
          typeof source.is_visible === 'boolean' ? source.is_visible : def.visible,
        publishedOrder:
          typeof source.display_order === 'number'
            ? source.display_order
            : def.order,
        hasUnpublishedChanges: Boolean(source.has_unpublished_changes),
      };
    })
    .sort((a, b) => a.order - b.order);
}

export async function loadAdminCmsState() {
  const guard = await requireAuthenticatedAdminSession('load CMS content');
  if (!guard.ok) {
    return {
      configured: guard.configured,
      cmsTablesReady: false,
      servicesAvailable: false,
      branding: DEFAULT_BRANDING,
      announcement: DEFAULT_ANNOUNCEMENT,
      layout: DEFAULT_LAYOUT_SETTINGS,
      animations: DEFAULT_ANIMATION_SETTINGS,
      seo: DEFAULT_SEO_SETTINGS,
      contact: DEFAULT_CONTACT_CMS,
      homeSections: mergeAdminSections(DEFAULT_HOME_SECTIONS),
      aboutSections: mergeAdminSections(DEFAULT_ABOUT_SECTIONS),
      directorSections: mergeAdminSections(DEFAULT_DIRECTOR_SECTIONS),
      portfolioHero: DEFAULT_PORTFOLIO_HERO,
      filmsHero: DEFAULT_FILMS_HERO,
      albums: [],
      services: [],
      error: guard.error,
    };
  }

  const [settingsRes, pagesRes, sectionsRes, albumsRes, servicesRes] =
    await Promise.all([
      supabase.from('website_settings').select('setting_key, setting_value, updated_at'),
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
      supabase
        .from('albums')
        .select('id, title, slug, category, is_featured, is_published, display_order')
        .order('display_order', { ascending: true }),
      supabase
        .from('services')
        .select('id, title, discipline, description, image_url, is_active, display_order')
        .order('display_order', { ascending: true }),
    ]);

  const pagesMissing = pagesRes.error?.code === 'PGRST205';
  const sectionsMissing = sectionsRes.error?.code === 'PGRST205';
  const servicesMissing = servicesRes.error?.code === 'PGRST205';
  const cmsTablesReady = !pagesMissing && !sectionsMissing;

  const fatalError =
    settingsRes.error ||
    albumsRes.error ||
    (pagesRes.error && !pagesMissing ? pagesRes.error : null) ||
    (sectionsRes.error && !sectionsMissing ? sectionsRes.error : null) ||
    (servicesRes.error && !servicesMissing ? servicesRes.error : null);

  if (fatalError) {
    return {
      configured: true,
      cmsTablesReady,
      servicesAvailable: !servicesMissing,
      branding: DEFAULT_BRANDING,
      announcement: DEFAULT_ANNOUNCEMENT,
      layout: DEFAULT_LAYOUT_SETTINGS,
      animations: DEFAULT_ANIMATION_SETTINGS,
      seo: DEFAULT_SEO_SETTINGS,
      contact: DEFAULT_CONTACT_CMS,
      homeSections: mergeAdminSections(DEFAULT_HOME_SECTIONS),
      aboutSections: mergeAdminSections(DEFAULT_ABOUT_SECTIONS),
      directorSections: mergeAdminSections(DEFAULT_DIRECTOR_SECTIONS),
      portfolioHero: DEFAULT_PORTFOLIO_HERO,
      filmsHero: DEFAULT_FILMS_HERO,
      albums: [],
      services: [],
      error: fatalError.message,
    };
  }

  const settings = {};
  (settingsRes.data || []).forEach((row) => {
    settings[row.setting_key] = row.setting_value;
  });

  const pagesRows = pagesMissing ? [] : pagesRes.data || [];
  const sectionsRows = sectionsMissing ? [] : sectionsRes.data || [];

  const homeDbRows = sectionsRows.filter((s) => s.page_key === 'home');
  const aboutDbRows = sectionsRows.filter((s) => s.page_key === 'about');
  const directorDbRows = sectionsRows.filter((s) => s.page_key === 'director');

  const homeSections = mergeAdminSections(
    DEFAULT_HOME_SECTIONS,
    homeDbRows,
    settings.cms_home_draft?.sections || settings.cms_home_published?.sections || []
  );

  const aboutSections = mergeAdminSections(
    DEFAULT_ABOUT_SECTIONS,
    aboutDbRows,
    settings.cms_about_draft?.sections || settings.cms_about_published?.sections || []
  );

  const directorSections = mergeAdminSections(
    DEFAULT_DIRECTOR_SECTIONS,
    directorDbRows,
    settings.cms_director_draft?.sections ||
      settings.cms_director_published?.sections ||
      []
  );

  const pageMap = {};
  pagesRows.forEach((p) => {
    pageMap[p.page_key] = p;
  });

  const seoPages = { ...DEFAULT_SEO_SETTINGS.pages };
  ['home', 'about', 'director', 'portfolio', 'films', 'blog', 'contact'].forEach((pk) => {
    const row = pageMap[pk];
    seoPages[pk] = {
      ...seoPages[pk],
      ...(settings.site_seo?.pages?.[pk] || {}),
      ...(row?.draft_seo_title || row?.seo_title
        ? { title: row.draft_seo_title || row.seo_title }
        : {}),
      ...(row?.draft_seo_description || row?.seo_description
        ? { description: row.draft_seo_description || row.seo_description }
        : {}),
    };
  });

  const contact = {
    ...DEFAULT_CONTACT_CMS,
    ...(settings.public_contact || {}),
    ...(settings.social_links || {}),
    ...(settings.cms_contact_published || {}),
    ...(settings.cms_contact_draft || {}),
  };
  if (settings.public_contact?.whatsapp_number && !contact.whatsappNumber) {
    contact.whatsappNumber = settings.public_contact.whatsapp_number;
  }

  return {
    configured: true,
    cmsTablesReady,
    servicesAvailable: !servicesMissing,
    branding: {
      ...DEFAULT_BRANDING,
      ...(settings.studio_tagline?.text
        ? { tagline: settings.studio_tagline.text }
        : {}),
      ...(settings.site_branding || {}),
    },
    announcement: {
      ...DEFAULT_ANNOUNCEMENT,
      ...(settings.site_announcement || {}),
    },
    layout: {
      ...DEFAULT_LAYOUT_SETTINGS,
      ...(settings.site_layout || {}),
    },
    animations: {
      ...DEFAULT_ANIMATION_SETTINGS,
      ...(settings.site_animations || {}),
    },
    seo: {
      ogImageUrl: settings.site_seo?.ogImageUrl || DEFAULT_SEO_SETTINGS.ogImageUrl,
      pages: seoPages,
    },
    contact,
    homeSections,
    aboutSections,
    directorSections,
    portfolioHero: {
      ...DEFAULT_PORTFOLIO_HERO,
      ...(pageMap.portfolio?.draft_data?.hero ||
        pageMap.portfolio?.published_data?.hero ||
        {}),
    },
    filmsHero: {
      ...DEFAULT_FILMS_HERO,
      ...(pageMap.films?.draft_data?.hero ||
        pageMap.films?.published_data?.hero ||
        {}),
    },
    albums: albumsRes.data || [],
    services: servicesMissing ? [] : servicesRes.data || [],
    error: null,
  };
}

export async function saveGlobalSetting(settingKey, settingValue) {
  const guard = await requireAuthenticatedAdminSession('save website settings');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data, error } = await supabase
    .from('website_settings')
    .upsert(
      { setting_key: settingKey, setting_value: settingValue },
      { onConflict: 'setting_key' }
    )
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  clearPublicQueryCache('cms:');
  clearPublicQueryCache('settings:');
  return { ok: true, data, error: null };
}

export async function savePageSections({ pageKey, sections, publish = false }) {
  const guard = await requireAuthenticatedAdminSession(`save ${pageKey} sections`);
  if (!guard.ok) return { ok: false, error: guard.error };

  const normalized = sections.map((sec, idx) => ({
    page_key: pageKey,
    section_key: sec.sectionKey,
    section_label: sec.sectionLabel || sec.sectionKey,
    draft_content: sec.content || {},
    draft_visible: sec.visible !== false,
    draft_order: idx,
    ...(publish
      ? {
          published_content: sec.content || {},
          is_visible: sec.visible !== false,
          display_order: idx,
          is_published: true,
          has_unpublished_changes: false,
        }
      : {
          has_unpublished_changes: true,
        }),
  }));

  const { error: secErr } = await supabase
    .from('website_sections')
    .upsert(normalized, { onConflict: 'page_key,section_key' });

  // Also persist structured draft/published snapshot in website_settings if section table missing
  const settingsKey = publish
    ? `cms_${pageKey}_published`
    : `cms_${pageKey}_draft`;
  const snapshotRes = await saveGlobalSetting(settingsKey, {
    sections: normalized,
    updatedAt: new Date().toISOString(),
  });

  if (publish) {
    // Also mirror hero image/tagline into legacy keys for seamless compatibility
    if (pageKey === 'home') {
      const heroSec = sections.find((s) => s.sectionKey === 'hero');
      if (heroSec) {
        await saveGlobalSetting('hero_media', {
          headline: `${heroSec.content.titleLine1 || ''} ${heroSec.content.titleItalic || ''}`.trim(),
          intro: heroSec.content.lead || '',
          image_url: heroSec.content.imageUrl || '',
          alt: heroSec.content.imageAlt || '',
        });
      }
    }
    await saveGlobalSetting(`cms_${pageKey}_draft`, {
      sections: normalized,
      updatedAt: new Date().toISOString(),
    });
  }

  if (secErr && secErr.code !== 'PGRST205') {
    return { ok: false, error: secErr.message };
  }

  if (!snapshotRes.ok) {
    return { ok: false, error: snapshotRes.error };
  }

  clearPublicQueryCache('cms:');
  clearPublicQueryCache('settings:');
  return {
    ok: true,
    usedFallback: secErr?.code === 'PGRST205',
    error: null,
  };
}

export async function saveContactCms({ contactData, publish = false }) {
  const guard = await requireAuthenticatedAdminSession('save contact details');
  if (!guard.ok) return { ok: false, error: guard.error };

  const draftRes = await saveGlobalSetting('cms_contact_draft', contactData);
  if (!draftRes.ok) return draftRes;

  if (publish) {
    const [r1, r2, r3] = await Promise.all([
      saveGlobalSetting('cms_contact_published', contactData),
      saveGlobalSetting('public_contact', {
        phone: contactData.phone,
        whatsapp_number: contactData.whatsappNumber,
        address: contactData.address,
        email: contactData.email,
        openingHours: contactData.openingHours,
      }),
      saveGlobalSetting('social_links', {
        instagram: contactData.instagram,
        youtube: contactData.youtube,
        facebook: contactData.facebook,
        reference_website: contactData.referenceWebsite,
      }),
    ]);

    const err = r1.error || r2.error || r3.error;
    if (err) return { ok: false, error: err };
  }

  clearPublicQueryCache('cms:');
  clearPublicQueryCache('settings:');
  return { ok: true, error: null };
}

export async function saveSeoSettings({ seo, publish = true }) {
  const guard = await requireAuthenticatedAdminSession('save SEO settings');
  if (!guard.ok) return { ok: false, error: guard.error };

  const res = await saveGlobalSetting('site_seo', seo);
  if (!res.ok) return res;

  // Sync per-page SEO into website_pages if table exists
  const pageEntries = Object.entries(seo.pages || {}).map(([pageKey, meta]) => ({
    page_key: pageKey,
    slug: pageKey === 'home' ? '/' : `/${pageKey}`,
    title: pageKey.charAt(0).toUpperCase() + pageKey.slice(1),
    draft_seo_title: meta.title || null,
    draft_seo_description: meta.description || null,
    draft_og_image_url: seo.ogImageUrl || null,
    ...(publish
      ? {
          seo_title: meta.title || null,
          seo_description: meta.description || null,
          og_image_url: seo.ogImageUrl || null,
          status: 'published',
          is_published: true,
          has_unpublished_changes: false,
        }
      : {
          has_unpublished_changes: true,
        }),
  }));

  const { error: pageErr } = await supabase
    .from('website_pages')
    .upsert(pageEntries, { onConflict: 'page_key' });

  if (pageErr && pageErr.code !== 'PGRST205') {
    return { ok: false, error: pageErr.message };
  }

  clearPublicQueryCache('cms:');
  return { ok: true, error: null };
}
