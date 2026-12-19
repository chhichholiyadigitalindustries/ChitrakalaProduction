import { STUDIO_INFO } from './studio';

/**
 * Prefixes local `public/` asset paths with Vite's configured `BASE_URL`
 * so subpath deployments (e.g. GitHub Pages `/ChitrakalaProduction/`) resolve cleanly.
 */
export function publicAsset(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return rawPath;
  if (/^(https?:|blob:|data:)/i.test(rawPath)) return rawPath;
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
  const baseSlug = base.replace(/^\/+/, '');
  let clean = rawPath.replace(/^\/+/, '');
  while (baseSlug && (clean === baseSlug || clean.startsWith(`${baseSlug}/`))) {
    clean = clean.slice(baseSlug.length).replace(/^\/+/, '');
  }
  return base ? `${base}/${clean}` : `/${clean}`;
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

const STUDIO_MEDIA_SLUG_RE =
  /^(?:\/[^/]+)*\/studio-media\/(?:full|thumb|sm)\/([^/?#]+)\.webp$/i;

/**
 * Extracts clean responsive WebP and AVIF variants for local studio photographs
 * so mobile and desktop viewports download appropriately sized plates.
 */
export function buildStudioMediaSources(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const match = rawUrl.trim().match(STUDIO_MEDIA_SLUG_RE);
  if (!match) return null;
  const slug = match[1];

  const smWebp = publicAsset(`/studio-media/sm/${slug}.webp`);
  const thumbWebp = publicAsset(`/studio-media/thumb/${slug}.webp`);
  const fullWebp = publicAsset(`/studio-media/full/${slug}.webp`);
  const fullAvif = publicAsset(`/studio-media/avif/full/${slug}.avif`);

  const avifSrcSet =
    slug === '5d3a1630'
      ? `${publicAsset('/studio-media/avif/sm/5d3a1630.avif')} 520w, ${publicAsset(
          '/studio-media/avif/thumb/5d3a1630.avif'
        )} 920w, ${fullAvif} 1680w`
      : undefined;

  return {
    slug,
    smWebp,
    thumbWebp,
    fullWebp,
    fullAvif,
    avifSrcSet,
    webpSrcSet: `${smWebp} 520w, ${thumbWebp} 920w, ${fullWebp} 1680w`,
  };
}

/**
 * Resolves unified responsive <picture> sources for local studio media, Pexels
 * samples, or optional Supabase transform endpoints without altering originals.
 */
export function buildResponsiveImageSources(
  rawUrl,
  { widths = [520, 920, 1400] } = {}
) {
  const studio = buildStudioMediaSources(rawUrl);
  if (studio) {
    return {
      avifSrcSet: studio.avifSrcSet,
      webpSrcSet: studio.webpSrcSet,
      fullAvif: studio.fullAvif,
      fallbackSrc: rawUrl.includes('/full/') ? studio.fullWebp : studio.thumbWebp,
    };
  }

  if (rawUrl && rawUrl.includes('images.pexels.com')) {
    return {
      avifSrcSet: undefined,
      webpSrcSet: buildPexelsSrcSet(rawUrl, widths, 'webp'),
      fullAvif: undefined,
      fallbackSrc: buildPexelsUrl(rawUrl, widths[widths.length - 1]),
    };
  }

  return {
    avifSrcSet: undefined,
    webpSrcSet: undefined,
    fullAvif: undefined,
    fallbackSrc: rawUrl,
  };
}

function resolveAbsoluteSiteUrl(baseUrl, pathOrUrl) {
  if (!pathOrUrl || typeof pathOrUrl !== 'string') return '';
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const origin = (() => {
    try {
      return new URL(baseUrl).origin;
    } catch {
      return baseUrl;
    }
  })();
  const basePath = (() => {
    try {
      return new URL(baseUrl).pathname.replace(/\/+$/, '');
    } catch {
      return '';
    }
  })();
  let clean = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  if (basePath && clean.startsWith(`${basePath}/`)) {
    return `${origin}${clean}`;
  }
  return `${baseUrl}${clean === '/' ? '/' : clean}`;
}

/**
 * Builds verified JSON-LD structured data without inventing ratings,
 * reviews, business hours, awards, or founding dates.
 */
export function buildStructuredData({
  pathname = '/',
  breadcrumbs = [],
  article = null,
  service = null,
}) {
  const baseUrl = STUDIO_INFO.siteUrl.replace(/\/$/, '');
  const normalizedPath =
    pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const currentUrl = article?.canonicalUrl
    ? article.canonicalUrl
    : `${baseUrl}${normalizedPath}`;
  const logoAbsoluteUrl = resolveAbsoluteSiteUrl(
    baseUrl,
    STUDIO_INFO.brandLogoUrl || '/favicon.svg'
  );
  const socialAbsoluteUrl = resolveAbsoluteSiteUrl(
    baseUrl,
    STUDIO_INFO.socialPreviewImage
  );

  const graph = [
    {
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: STUDIO_INFO.displayName,
      url: `${baseUrl}/`,
      logo: {
        '@type': 'ImageObject',
        url: logoAbsoluteUrl,
      },
      telephone: STUDIO_INFO.contact.phoneE164,
      sameAs: [STUDIO_INFO.contact.referenceWebsite, STUDIO_INFO.contact.instagram],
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
        'Photography studio and cinematic film production house based in Charkhi Dadri, Haryana, serving Bhiwani, Rohtak, Jhajjar, Hisar, Gurugram, and across Haryana & Delhi NCR.',
      url: `${baseUrl}/`,
      logo: logoAbsoluteUrl,
      telephone: STUDIO_INFO.contact.phoneE164,
      image: socialAbsoluteUrl,
      sameAs: [STUDIO_INFO.contact.referenceWebsite, STUDIO_INFO.contact.instagram],
      knowsAbout: [
        'Wedding Photography',
        'Pre-Wedding Photography',
        'Ring Ceremony Photography',
        'Fashion Photography',
        'Event Photography',
        'Portrait Photography',
        'Product Photography',
        'Maternity Photography',
        'Baby Photography',
        'Birthday Photography',
        'Food Photography',
        'Cinematic Wedding Films',
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: STUDIO_INFO.location.street,
        addressLocality: STUDIO_INFO.location.city,
        addressRegion: STUDIO_INFO.location.state,
        postalCode: STUDIO_INFO.location.postalCode,
        addressCountry: STUDIO_INFO.location.country,
      },
      areaServed: STUDIO_INFO.serviceAreas.map((area) => ({
        '@type': area === 'Haryana' ? 'AdministrativeArea' : 'City',
        name: area,
      })),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Photography & Wedding Film Services',
        itemListElement: STUDIO_INFO.services.map((svc) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: svc.title,
            description: svc.summary,
          },
        })),
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      url: `${baseUrl}/`,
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

  if (service) {
    graph.push({
      '@type': 'Service',
      '@id': `${currentUrl}#service`,
      name: service.name,
      serviceType: service.serviceType || service.name,
      description: service.description,
      provider: { '@id': `${baseUrl}/#localbusiness` },
      areaServed: (service.areasServed || STUDIO_INFO.serviceAreas).map((area) => ({
        '@type': area === 'Haryana' ? 'AdministrativeArea' : 'Place',
        name: area,
      })),
      url: currentUrl,
      image: service.image
        ? resolveAbsoluteSiteUrl(baseUrl, service.image)
        : socialAbsoluteUrl,
    });
  }

  if (article) {
    graph.push({
      '@type': 'BlogPosting',
      '@id': `${currentUrl}#article`,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${currentUrl}#webpage`,
      },
      headline: article.headline,
      description: article.description,
      image:
        article.images && article.images.length > 0
          ? article.images.map((u) => resolveAbsoluteSiteUrl(baseUrl, u))
          : [socialAbsoluteUrl],
      datePublished: article.datePublished || undefined,
      dateModified: article.dateModified || article.datePublished || undefined,
      author: {
        '@type': 'Person',
        name: article.authorName || 'Sanjay',
      },
      publisher: { '@id': `${baseUrl}/#organization` },
      articleSection: article.category || undefined,
      keywords: article.keywords || undefined,
    });
  }

  if (breadcrumbs.length > 0) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: `${baseUrl}${crumb.path === '/' ? '/' : crumb.path.replace(/\/+$/, '')}`,
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
