import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { buildStructuredData } from '../../config/seo';
import { STUDIO_INFO } from '../../config/studio';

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
  title,
  description,
  robots = 'index, follow',
  breadcrumbs,
  ogImage = STUDIO_INFO.socialPreviewImage,
}) {
  const { pathname } = useLocation();

  useEffect(() => {
    const fullTitle = title
      ? `${title} | ${STUDIO_INFO.displayName}`
      : `${STUDIO_INFO.displayName} — ${STUDIO_INFO.tagline}`;
    document.title = fullTitle;

    const baseUrl = STUDIO_INFO.siteUrl.replace(/\/$/, '');
    const canonicalUrl = `${baseUrl}${pathname === '/' ? '/' : pathname}`;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    upsertLink('canonical', canonicalUrl);

    // Open Graph
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', STUDIO_INFO.displayName);
    upsertMeta('property', 'og:locale', 'en_IN');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImage);

    // Twitter
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', ogImage);

    // JSON-LD Structured Data
    const defaultCrumbs =
      breadcrumbs ||
      (pathname === '/'
        ? [{ name: 'Home', path: '/' }]
        : [
            { name: 'Home', path: '/' },
            { name: title || 'Page', path: pathname },
          ]);

    const schema = buildStructuredData({
      pathname,
      breadcrumbs: defaultCrumbs,
    });

    let script = document.getElementById('chitrakala-jsonld');
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'chitrakala-jsonld';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  }, [title, description, robots, breadcrumbs, ogImage, pathname]);

  return null;
}
