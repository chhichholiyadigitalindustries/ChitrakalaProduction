import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { buildStructuredData } from '../../config/seo';
import { STUDIO_INFO } from '../../config/studio';
import { useSiteContent } from '../../context/SiteContentContext.jsx';

function upsertMeta(attrName, attrValue, content) {
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!content) {
    if (tag) tag.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function toAbsoluteUrl(baseUrl, urlOrPath) {
  if (!urlOrPath || typeof urlOrPath !== 'string') return '';
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const basePath = (() => {
    try {
      return new URL(baseUrl).pathname.replace(/\/+$/, '');
    } catch {
      return '';
    }
  })();
  const origin = (() => {
    try {
      return new URL(baseUrl).origin;
    } catch {
      return baseUrl;
    }
  })();
  const clean = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  if (basePath && clean.startsWith(`${basePath}/`)) {
    return `${origin}${clean}`;
  }
  return `${baseUrl}${clean}`;
}

function upsertLink(rel, href) {
  if (!href) return;
  let tag = document.querySelector(`link[rel="${rel}"]`);
  if (!tag) {
    tag = document.createElement('link');
    tag.setAttribute('rel', rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute('href', href);
}

export default function PageMeta({
  pageKey,
  title,
  description,
  robots = 'index, follow',
  breadcrumbs,
  ogImage,
  ogType = 'website',
  canonicalUrl: explicitCanonical,
  keywords,
  article = null,
  service = null,
}) {
  const { pathname } = useLocation();
  const { cms } = useSiteContent();

  const seoOverride = pageKey ? cms?.seo?.pages?.[pageKey] : null;
  const effectiveTitle = seoOverride?.title?.trim() || title;
  const effectiveDesc = seoOverride?.description?.trim() || description;
  const effectiveOgImage =
    ogImage || cms?.seo?.ogImageUrl?.trim() || STUDIO_INFO.socialPreviewImage;
  const siteDisplayName =
    cms?.branding?.displayName?.trim() || STUDIO_INFO.displayName;
  const siteTagline = cms?.branding?.tagline?.trim() || STUDIO_INFO.tagline;

  useEffect(() => {
    const fullTitle = effectiveTitle
      ? `${effectiveTitle} | ${siteDisplayName}`
      : `${siteDisplayName} — ${siteTagline}`;
    document.title = fullTitle;

    const baseUrl = STUDIO_INFO.siteUrl.replace(/\/$/, '');
    const normalizedPath =
      pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const canonicalUrl =
      explicitCanonical?.trim() || `${baseUrl}${normalizedPath}`;
    const absoluteOgImage = toAbsoluteUrl(baseUrl, effectiveOgImage);

    upsertMeta('name', 'description', effectiveDesc);
    upsertMeta('name', 'keywords', keywords || null);
    upsertMeta('name', 'robots', robots);
    upsertLink('canonical', canonicalUrl);

    // Open Graph
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', siteDisplayName);
    upsertMeta('property', 'og:locale', 'en_IN');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', effectiveDesc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', absoluteOgImage);
    upsertMeta(
      'property',
      'article:published_time',
      ogType === 'article' ? article?.datePublished : null
    );
    upsertMeta(
      'property',
      'article:modified_time',
      ogType === 'article' ? article?.dateModified : null
    );
    upsertMeta(
      'property',
      'article:section',
      ogType === 'article' ? article?.category : null
    );

    // Twitter
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', effectiveDesc);
    upsertMeta('name', 'twitter:image', absoluteOgImage);

    // JSON-LD Structured Data
    const defaultCrumbs =
      breadcrumbs ||
      (normalizedPath === '/'
        ? [{ name: 'Home', path: '/' }]
        : [
            { name: 'Home', path: '/' },
            { name: effectiveTitle || 'Page', path: normalizedPath },
          ]);

    const schema = buildStructuredData({
      pathname: normalizedPath,
      breadcrumbs: defaultCrumbs,
      article: article ? { ...article, canonicalUrl } : null,
      service,
    });

    let script = document.getElementById('chitrakala-jsonld');
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'chitrakala-jsonld';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  }, [
    effectiveTitle,
    effectiveDesc,
    effectiveOgImage,
    siteDisplayName,
    siteTagline,
    robots,
    breadcrumbs,
    pathname,
    ogType,
    explicitCanonical,
    keywords,
    article,
    service,
  ]);

  return null;
}
