import { Link } from 'react-router-dom';
import {
  normalizeTelHref,
  normalizeWhatsappHref,
} from '../config/cmsDefaults.js';
import { publicAsset } from '../config/seo.js';
import {
  LOCATION_BY_SLUG,
  SERVICE_BY_SLUG,
} from '../config/seoContent.js';
import { STUDIO_INFO } from '../config/studio.js';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import EditorialFrame from '../components/media/EditorialFrame';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import NotFoundPage from './NotFoundPage.jsx';

export default function LocationDetailPage({ locationSlug }) {
  const loc = LOCATION_BY_SLUG[locationSlug];
  const { cms } = useSiteContent();
  const contact = cms?.contact || {};

  if (!loc) {
    return <NotFoundPage />;
  }

  const popularServices = loc.popularServices
    .map((s) => SERVICE_BY_SLUG[s])
    .filter(Boolean);
  const canonicalPath = `/${loc.slug}`;

  return (
    <>
      <PageMeta
        title={loc.seoTitle}
        description={loc.metaDescription}
        keywords={loc.keywords}
        ogImage={publicAsset(loc.heroImage)}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Areas We Serve', path: '/areas-we-serve' },
          { name: loc.cityName, path: canonicalPath },
        ]}
        service={{
          name: `Photography Services in ${loc.cityName}`,
          serviceType: 'Wedding & Event Photography',
          description: loc.metaDescription,
          image: publicAsset(loc.heroImage),
          areasServed: [loc.cityName, 'Charkhi Dadri', 'Haryana'],
        }}
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <nav className="blog-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/areas-we-serve">Areas We Serve</Link>
            <span aria-hidden="true">/</span>
            <span>{loc.cityName}</span>
          </nav>

          <div className="seo-hero-split">
            <div className="page-hero__inner" style={{ margin: 0 }}>
              <span className="eyebrow">{loc.eyebrow}</span>
              <h1 className="heading-hero">{loc.h1}</h1>
              <p className="lead">{loc.lead}</p>
              <p className="seo-note-muted">{loc.travelNote}</p>
              <div className="seo-inline-links" style={{ marginTop: '0.75rem' }}>
                <Link to="/contact" className="btn btn--primary">
                  Book Photography in {loc.cityName}
                </Link>
                <a
                  href={normalizeWhatsappHref(contact.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--whatsapp"
                >
                  WhatsApp Studio
                </a>
                <a
                  href={normalizeTelHref(contact.phone)}
                  className="btn btn--phone phone-number"
                >
                  {contact.phone || STUDIO_INFO.contact.phoneDisplay}
                </a>
              </div>
            </div>

            <div className="seo-hero-plate">
              <EditorialFrame
                src={publicAsset(loc.heroImage)}
                alt={loc.heroAlt}
                aspectRatio="4/5"
                eager
                priority
                sizes="(max-width: 900px) 92vw, 42vw"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section surface-charcoal">
        <div className="container">
          <div className="seo-article-layout">
            <div className="seo-article-main">
              <Reveal variant="soft">
                <article className="seo-content-block">
                  <h2 className="heading-lg">
                    How Chitrakala Production Covers {loc.cityName}
                  </h2>
                  {loc.introParagraphs.map((paragraph, idx) => (
                    <p key={idx} className="body-copy">
                      {paragraph}
                    </p>
                  ))}
                </article>
              </Reveal>

              <Reveal delay={80} variant="soft">
                <article className="seo-content-block" style={{ marginTop: '2.5rem' }}>
                  <h2 className="heading-lg">
                    Available Services in {loc.cityName}
                  </h2>
                  <div className="seo-related-cards" style={{ marginTop: '1.25rem' }}>
                    {popularServices.map((svc) => (
                      <Link
                        key={svc.slug}
                        to={`/services/${svc.slug}`}
                        className="seo-mini-link-card seo-mini-link-card--dark"
                      >
                        <span className="eyebrow">{svc.eyebrow}</span>
                        <strong>{svc.title}</strong>
                        <span>Explore service details →</span>
                      </Link>
                    ))}
                  </div>
                </article>
              </Reveal>
            </div>

            <aside className="seo-article-aside">
              <div className="seo-aside-card">
                <span className="eyebrow">Key Benefits</span>
                <h2 className="heading-md" style={{ marginTop: '0.5rem' }}>
                  Booking From Charkhi Dadri
                </h2>
                <ul className="seo-check-list">
                  {loc.localAdvantages.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>

              <div className="seo-aside-card">
                <span className="eyebrow">Verified Studio Office</span>
                <p className="body-copy" style={{ marginTop: '0.5rem' }}>
                  {contact.address || STUDIO_INFO.location.fullAddress}
                </p>
                <a
                  href={normalizeTelHref(contact.phone)}
                  className="phone-number seo-direct-phone"
                >
                  {contact.phone || STUDIO_INFO.contact.phoneDisplay}
                </a>
                {contact.mapsUrl && (
                  <a
                    href={contact.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-editorial"
                  >
                    Open Google Maps Directions ↗
                  </a>
                )}
              </div>

              <div className="seo-aside-card">
                <span className="eyebrow">Nearby Haryana Guides</span>
                <div className="seo-stack-links">
                  {loc.nearbyLinks.map((lnk) => (
                    <Link key={lnk.to} to={lnk.to} className="link-editorial">
                      {lnk.label} →
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
