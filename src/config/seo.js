import { STUDIO_INFO } from './studio';

/**
 * Prefixes local `public/` asset paths with Vite's configured `BASE_URL`
 * so subpath deployments (e.g. GitHub Pages `/ChitrakalaProduction/`) resolve cleanly.
 */
export function publicAsset(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return rawPath;
  if (/^(https?:|blob:|data:)/i.test(rawPath)) return rawPath;
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
  const clean = rawPath.replace(/^\/+/, '');
  return `${base}/${clean}`;
}

/**
 * Generates responsive Pexels image URLs with optional WebP format negotiation.
 */
export function buildPexelsUrl(rawUrl, width, format) {
  if (!rawUrl || !rawUrl.includes('images.pexels.com')) return rawUrl;
  try {
    const url = new URL(rawUrl);
    url.searchParams.set('auto', 'compress');
    url.searchParams.set('cs', 'tinysrgb');
    if (width) url.searchParams.set('w', String(width));
    if (format) url.searchParams.set('fm', format);
    return url.toString();
  } catch {
    return rawUrl;
  }
}

export function buildPexelsSrcSet(rawUrl, widths = [600, 1000, 1400], format) {
  if (!rawUrl || !rawUrl.includes('images.pexels.com')) return undefined;
  return widths
    .map((w) => `${buildPexelsUrl(rawUrl, w, format)} ${w}w`)
    .join(', ');
}

/**
 * Builds verified JSON-LD structured data without inventing ratings,
 * reviews, business hours, awards, or founding dates.
 */
export function buildStructuredData({ pathname = '/', breadcrumbs = [] }) {
  const baseUrl = STUDIO_INFO.siteUrl.replace(/\/$/, '');
  const currentUrl = `${baseUrl}${pathname === '/' ? '' : pathname}`;

  const graph = [
    {
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: STUDIO_INFO.displayName,
      url: baseUrl,
      telephone: STUDIO_INFO.contact.phoneE164,
      sameAs: [STUDIO_INFO.contact.referenceWebsite],
      address: {
        '@type': 'PostalAddress',
        streetAddress: STUDIO_INFO.location.street,
        addressLocality: STUDIO_INFO.location.city,
        addressRegion: STUDIO_INFO.location.state,
        postalCode: STUDIO_INFO.location.postalCode,
        addressCountry: STUDIO_INFO.location.country,
      },
    },
    {
      '@type': ['LocalBusiness', 'ProfessionalService'],
      '@id': `${baseUrl}/#localbusiness`,
      name: STUDIO_INFO.displayName,
      description:
        'Wedding photography studio and cinematic wedding film production house based in Charkhi Dadri, serving Bhiwani, Rohtak, Hisar, Jhajjar, Haryana, and Delhi NCR.',
      url: baseUrl,
      telephone: STUDIO_INFO.contact.phoneE164,
      image: STUDIO_INFO.socialPreviewImage,
      sameAs: [STUDIO_INFO.contact.referenceWebsite],
      address: {
        '@type': 'PostalAddress',
        streetAddress: STUDIO_INFO.location.street,
        addressLocality: STUDIO_INFO.location.city,
        addressRegion: STUDIO_INFO.location.state,
        postalCode: STUDIO_INFO.location.postalCode,
        addressCountry: STUDIO_INFO.location.country,
      },
      areaServed: STUDIO_INFO.serviceAreas.map((area) => ({
        '@type': 'Place',
        name: area,
      })),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Wedding Photography & Videography Services',
        itemListElement: STUDIO_INFO.services.map((service) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: service.title,
            description: service.summary,
          },
        })),
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      url: baseUrl,
      name: STUDIO_INFO.displayName,
      publisher: { '@id': `${baseUrl}/#organization` },
    },
    {
      '@type': 'WebPage',
      '@id': `${currentUrl}#webpage`,
      url: currentUrl,
      isPartOf: { '@id': `${baseUrl}/#website` },
      about: { '@id': `${baseUrl}/#localbusiness` },
    },
  ];

  if (breadcrumbs.length > 0) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: `${baseUrl}${crumb.path === '/' ? '' : crumb.path}`,
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
