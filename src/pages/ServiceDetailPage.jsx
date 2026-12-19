import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  normalizeTelHref,
  normalizeWhatsappHref,
} from '../config/cmsDefaults.js';
import { publicAsset } from '../config/seo.js';
import {
  HARYANA_CORE_CITIES,
  SERVICE_BY_SLUG,
  SERVICES_SEO,
} from '../config/seoContent.js';
import { STUDIO_INFO } from '../config/studio.js';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import { fetchPublishedBlogs } from '../services/blogService.js';
import { fetchPublishedGalleryPhotos } from '../services/galleryService.js';
import EditorialFrame from '../components/media/EditorialFrame';
import LightboxModal from '../components/ui/LightboxModal';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import NotFoundPage from './NotFoundPage.jsx';

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const service = SERVICE_BY_SLUG[slug];
  const { cms } = useSiteContent();
  const contact = cms?.contact || {};

  const [galleryPhotos, setGalleryPhotos] = useState([]);
  const [relatedBlogs, setRelatedBlogs] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  useEffect(() => {
    if (!service) return undefined;
    let active = true;
    setLightboxIndex(-1);

    fetchPublishedGalleryPhotos({ category: service.portfolioCategory })
      .then((res) => {
        if (active) setGalleryPhotos((res.data || []).slice(0, 6));
      })
      .catch(() => {
        if (active) setGalleryPhotos([]);
      });

    fetchPublishedBlogs({ category: service.blogCategory })
      .then((res) => {
        if (!active) return;
        const rows = res.data || [];
        if (rows.length > 0) {
          setRelatedBlogs(rows.slice(0, 3));
        } else {
          fetchPublishedBlogs()
            .then((allRes) => {
              if (active) setRelatedBlogs((allRes.data || []).slice(0, 3));
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (active) setRelatedBlogs([]);
      });

    return () => {
      active = false;
    };
  }, [service]);

  if (!service) {
    return <NotFoundPage />;
  }

  const relatedServices = service.relatedSlugs
    .map((s) => SERVICE_BY_SLUG[s])
    .filter(Boolean);

  const canonicalPath = `/services/${service.slug}`;

  return (
    <>
      <PageMeta
        title={service.seoTitle}
        description={service.metaDescription}
        keywords={service.keywords}
        ogImage={publicAsset(service.coverImage)}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Services', path: '/services' },
          { name: service.title, path: canonicalPath },
        ]}
        service={{
          name: service.title,
          serviceType: service.portfolioCategory,
          description: service.metaDescription,
          image: publicAsset(service.coverImage),
          areasServed: HARYANA_CORE_CITIES,
        }}
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <nav className="blog-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/services">Services</Link>
            <span aria-hidden="true">/</span>
            <span>{service.title}</span>
          </nav>

          <div className="seo-hero-split">
            <div className="page-hero__inner" style={{ margin: 0 }}>
              <span className="eyebrow">{service.eyebrow}</span>
              <h1 className="heading-hero">{service.h1}</h1>
              <p className="lead">{service.lead}</p>
              <div className="seo-inline-links" style={{ marginTop: '0.75rem' }}>
                <Link to="/contact" className="btn btn--primary">
                  Enquire About {service.title}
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
                src={publicAsset(service.coverImage)}
                alt={service.coverAlt}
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
              {service.sections.map((sec) => (
                <Reveal key={sec.heading} variant="soft">
                  <article className="seo-content-block">
                    <h2 className="heading-lg">{sec.heading}</h2>
                    {sec.paragraphs.map((p, idx) => (
                      <p key={idx} className="body-copy">
                        {p}
                      </p>
                    ))}
                  </article>
                </Reveal>
              ))}
            </div>

            <aside className="seo-article-aside">
              <div className="seo-aside-card">
                <span className="eyebrow">What Is Included</span>
                <h2 className="heading-md" style={{ marginTop: '0.5rem' }}>
                  Session Highlights
                </h2>
                <ul className="seo-check-list">
                  {service.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="seo-aside-card">
                <span className="eyebrow">Studio &amp; Service Areas</span>
                <p className="body-copy" style={{ marginTop: '0.5rem' }}>
                  Studio Base: {contact.address || STUDIO_INFO.location.fullAddress}.
                  Accepting assignments across Charkhi Dadri, Bhiwani, Rohtak,
                  Jhajjar, Hisar, Gurugram, and Haryana.
                </p>
                <div className="seo-inline-links" style={{ marginTop: '0.75rem' }}>
                  <Link to="/areas-we-serve" className="link-editorial">
                    Areas We Serve Across Haryana →
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {galleryPhotos.length > 0 && (
        <section className="section surface-obsidian">
          <div className="container">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                gap: '1.25rem',
                marginBottom: '2.25rem',
              }}
            >
              <div>
                <span className="eyebrow">From Our Portfolio</span>
                <h2 className="heading-lg" style={{ marginTop: '0.45rem' }}>
                  {service.title}{' '}
                  <span className="italic-accent">Showcase</span>
                </h2>
              </div>
              <Link
                to={`/portfolio?category=${encodeURIComponent(service.portfolioCategory)}`}
                className="link-editorial"
              >
                Open Full {service.title} Gallery →
              </Link>
            </div>

            <div className="portfolio-masonry">
              {galleryPhotos.map((photo, idx) => (
                <Reveal
                  key={photo.id}
                  delay={Math.min(idx * 55, 165)}
                  variant="soft"
                  className="portfolio-masonry__item"
                >
                  <EditorialFrame
                    src={photo.thumbnailSrc}
                    alt={photo.alt || `${service.title} photograph by Chitrakala Production`}
                    title={photo.title}
                    meta={photo.category}
                    aspectRatio={photo.aspectRatio || '4/5'}
                    sizes="(max-width: 679px) 94vw, (max-width: 1079px) 46vw, 31vw"
                    onSelect={() => setLightboxIndex(idx)}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section surface-ivory">
        <div className="container">
          <div className="seo-related-split">
            <div>
              <span className="eyebrow">Related Services</span>
              <h2 className="heading-lg" style={{ marginTop: '0.5rem' }}>
                Explore Connected Genres
              </h2>
              <div className="seo-related-cards" style={{ marginTop: '1.5rem' }}>
                {relatedServices.map((rel) => (
                  <Link
                    key={rel.slug}
                    to={`/services/${rel.slug}`}
                    className="seo-mini-link-card"
                  >
                    <span className="eyebrow">{rel.eyebrow}</span>
                    <strong>{rel.title}</strong>
                    <span>View service guide →</span>
                  </Link>
                ))}
              </div>

              <div className="seo-inline-links" style={{ marginTop: '1.75rem' }}>
                <Link to="/services" className="link-editorial">
                  All {SERVICES_SEO.length} Photography Services →
                </Link>
                <Link
                  to={`/portfolio?category=${encodeURIComponent(service.portfolioCategory)}`}
                  className="link-editorial"
                >
                  Browse {service.portfolioCategory} Portfolio →
                </Link>
              </div>
            </div>

            <div>
              <span className="eyebrow">From the Journal</span>
              <h2 className="heading-lg" style={{ marginTop: '0.5rem' }}>
                Guides &amp; Stories
              </h2>
              {relatedBlogs.length > 0 ? (
                <div className="seo-related-cards" style={{ marginTop: '1.5rem' }}>
                  {relatedBlogs.map((post) => (
                    <Link
                      key={post.id}
                      to={`/blog/${post.slug}`}
                      className="seo-mini-link-card"
                    >
                      <span className="eyebrow">{post.category}</span>
                      <strong>{post.title}</strong>
                      <span>Read article →</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="seo-aside-card seo-aside-card--light" style={{ marginTop: '1.5rem' }}>
                  <p className="body-copy">
                    Read seasonal photography insights, wedding timeline ideas,
                    and lighting advice from our Charkhi Dadri studio.
                  </p>
                  <Link
                    to="/blog"
                    className="link-editorial"
                    style={{ marginTop: '0.75rem', display: 'inline-block' }}
                  >
                    Visit Studio Blog →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <LightboxModal
        items={galleryPhotos}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(-1)}
      />
    </>
  );
}
