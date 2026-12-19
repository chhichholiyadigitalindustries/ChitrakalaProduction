import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { buildStructuredData } from '../../config/seo';
import { STUDIO_INFO } from '../../config/studio';
import { useSiteContent } from '../../context/SiteContentContext.jsx';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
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
    const canonicalUrl =
      explicitCanonical?.trim() ||
      `${baseUrl}${pathname === '/' ? '/' : pathname}`;

    upsertMeta('name', 'description', effectiveDesc);
    if (keywords) upsertMeta('name', 'keywords', keywords);
    upsertMeta('name', 'robots', robots);
    upsertLink('canonical', canonicalUrl);

    // Open Graph
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', siteDisplayName);
    upsertMeta('property', 'og:locale', 'en_IN');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', effectiveDesc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', effectiveOgImage);
    if (ogType === 'article' && article?.datePublished) {
      upsertMeta('property', 'article:published_time', article.datePublished);
    }
    if (ogType === 'article' && article?.dateModified) {
      upsertMeta('property', 'article:modified_time', article.dateModified);
    }
    if (ogType === 'article' && article?.category) {
      upsertMeta('property', 'article:section', article.category);
    }

    // Twitter
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', effectiveDesc);
    upsertMeta('name', 'twitter:image', effectiveOgImage);

    // JSON-LD Structured Data
    const defaultCrumbs =
      breadcrumbs ||
      (pathname === '/'
        ? [{ name: 'Home', path: '/' }]
        : [
            { name: 'Home', path: '/' },
            { name: effectiveTitle || 'Page', path: pathname },
          ]);

    const schema = buildStructuredData({
      pathname,
      breadcrumbs: defaultCrumbs,
      article: article ? { ...article, canonicalUrl } : null,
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
  ]);

  return null;
}
