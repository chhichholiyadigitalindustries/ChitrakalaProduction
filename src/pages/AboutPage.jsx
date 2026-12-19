import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { normalizeTelHref } from '../config/cmsDefaults.js';
import { publicAsset } from '../config/seo.js';
import { STUDIO_INFO } from '../config/studio';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import {
  ABOUT_EDITORIAL_GALLERY,
  STUDIO_CRAFT_PLACEHOLDER,
} from '../data/placeholderMedia';
import { getStudioServices } from '../services/mediaRepository';
import EditorialFrame from '../components/media/EditorialFrame';
import EditorialDivider from '../components/ui/EditorialDivider';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import SectionHeader from '../components/ui/SectionHeader';

export default function AboutPage() {
  const { cms } = useSiteContent();
  const [services, setServices] = useState(STUDIO_INFO.services);

  useEffect(() => {
    let mounted = true;
    getStudioServices().then((servicesRes) => {
      if (!mounted) return;
      if (servicesRes.data && servicesRes.data.length > 0) {
        setServices(servicesRes.data);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const sections = cms?.aboutSections || [];
  const sectionMap = Object.fromEntries(
    sections.map((s) => [s.sectionKey, s])
  );
  const contact = cms?.contact || {};
  const branding = cms?.branding || {};

  const heroSec = sectionMap.about_hero;
  const visionSec = sectionMap.about_vision;
  const storySec = sectionMap.about_storytelling;
  const discSec = sectionMap.about_disciplines;

  const pillars = storySec
    ? [
        {
          number: storySec.content.pillar1Number || '01',
          title: storySec.content.pillar1Title,
          description: storySec.content.pillar1Description,
        },
        {
          number: storySec.content.pillar2Number || '02',
          title: storySec.content.pillar2Title,
          description: storySec.content.pillar2Description,
        },
        {
          number: storySec.content.pillar3Number || '03',
          title: storySec.content.pillar3Title,
          description: storySec.content.pillar3Description,
        },
      ].filter((p) => p.title)
    : [];

  const galleryFrames = storySec
    ? [
        {
          id: 'about-frame-01',
          src: publicAsset(
            storySec.content.gallery1Url || ABOUT_EDITORIAL_GALLERY[0].src
          ),
          fallbackSrc: ABOUT_EDITORIAL_GALLERY[0].fallbackSrc,
          alt: storySec.content.gallery1Title || ABOUT_EDITORIAL_GALLERY[0].alt,
          title: storySec.content.gallery1Title || ABOUT_EDITORIAL_GALLERY[0].title,
          meta: storySec.content.gallery1Meta || ABOUT_EDITORIAL_GALLERY[0].meta,
          aspectRatio: '4/5',
        },
        {
          id: 'about-frame-02',
          src: publicAsset(
            storySec.content.gallery2Url || ABOUT_EDITORIAL_GALLERY[1].src
          ),
          fallbackSrc: ABOUT_EDITORIAL_GALLERY[1].fallbackSrc,
          alt: storySec.content.gallery2Title || ABOUT_EDITORIAL_GALLERY[1].alt,
          title: storySec.content.gallery2Title || ABOUT_EDITORIAL_GALLERY[1].title,
          meta: storySec.content.gallery2Meta || ABOUT_EDITORIAL_GALLERY[1].meta,
          aspectRatio: '4/5',
        },
      ]
    : [];

  return (
    <>
      <PageMeta
        pageKey="about"
        title="The Studio — Wedding Photography in Haryana"
        description={`Learn about ${branding.displayName || STUDIO_INFO.displayName}, a wedding photography studio in Charkhi Dadri offering candid photography, bridal photography, pre-wedding photography, and wedding videography across Haryana and Delhi NCR.`}
      />

      {heroSec?.visible !== false && heroSec && (
        <section className="page-hero surface-obsidian">
          <div className="container">
            <div className="page-hero__inner">
              <span className="eyebrow">{heroSec.content.eyebrow}</span>
              <h1 className="heading-hero">
                {heroSec.content.title}{' '}
                {heroSec.content.italicWord && (
                  <span className="italic-accent">
                    {heroSec.content.italicWord}
                  </span>
                )}
              </h1>
              <p className="lead">{heroSec.content.description}</p>
            </div>
          </div>
        </section>
      )}

      {visionSec?.visible !== false && visionSec && (
        <section className="section surface-charcoal">
          <div className="container">
            <div className="manifesto-grid">
              <Reveal variant="clip">
                <EditorialFrame
                  src={publicAsset(
                    visionSec.content.imageUrl || STUDIO_CRAFT_PLACEHOLDER.src
                  )}
                  fallbackSrc={STUDIO_CRAFT_PLACEHOLDER.fallbackSrc}
                  alt={
                    visionSec.content.imageTitle || STUDIO_CRAFT_PLACEHOLDER.alt
                  }
                  aspectRatio="4/5"
                  eager
                  priority
                  sizes="(max-width: 900px) 92vw, 46vw"
                  title={visionSec.content.imageTitle}
                  meta={visionSec.content.imageMeta}
                />
              </Reveal>

              <Reveal delay={100}>
                <div className="manifesto-copy">
                  <span className="eyebrow">{visionSec.content.eyebrow}</span>
                  <h2 className="heading-lg">{visionSec.content.title}</h2>
                  {visionSec.content.body1 && (
                    <p className="body-copy">{visionSec.content.body1}</p>
                  )}
                  {visionSec.content.body2 && (
                    <p className="body-copy">{visionSec.content.body2}</p>
                  )}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                    {visionSec.content.primaryCtaLabel && (
                      <Link
                        to={visionSec.content.primaryCtaLink || '/portfolio'}
                        className="btn btn--primary"
                      >
                        {visionSec.content.primaryCtaLabel}
                      </Link>
                    )}
                    {visionSec.content.secondaryCtaLabel && (
                      <Link
                        to={visionSec.content.secondaryCtaLink || '/films'}
                        className="btn"
                      >
                        {visionSec.content.secondaryCtaLabel}
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {storySec?.visible !== false && storySec && (
        <section className="section surface-ivory">
          <div className="container">
            <Reveal>
              <SectionHeader
                eyebrow={storySec.content.eyebrow}
                title={storySec.content.title}
                italicWord={storySec.content.italicWord}
              />
            </Reveal>

            <div
              className="pillars-grid pillars-grid--three"
              style={{ marginTop: '3.25rem' }}
            >
              {pillars.map((pillar, index) => (
                <Reveal key={pillar.number} delay={index * 90} variant="soft">
                  <article className="pillar-card">
                    <span className="service-row__num">{pillar.number}</span>
                    <h3 className="heading-md">{pillar.title}</h3>
                    <p className="body-copy">{pillar.description}</p>
                  </article>
                </Reveal>
              ))}
            </div>

            <div style={{ marginTop: '3.5rem' }}>
              <EditorialDivider />
            </div>

            <div
              className="films-grid films-grid--two"
              style={{ marginTop: '2.5rem' }}
            >
              {galleryFrames.map((frame, idx) => (
                <Reveal
                  key={frame.id}
                  delay={idx * 90}
                  variant={idx % 2 === 0 ? 'clip' : 'soft'}
                >
                  <EditorialFrame
                    src={frame.src}
                    fallbackSrc={frame.fallbackSrc}
                    alt={frame.alt}
                    title={frame.title}
                    meta={frame.meta}
                    aspectRatio={frame.aspectRatio}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {discSec?.visible !== false && discSec && (
        <section className="section surface-obsidian">
          <div className="container">
            <Reveal>
              <SectionHeader
                eyebrow={discSec.content.eyebrow}
                title={discSec.content.title}
                italicWord={discSec.content.italicWord}
                description={discSec.content.description}
              />
            </Reveal>

            <div className="services-index" style={{ marginTop: '3rem' }}>
              {services.map((service, index) => (
                <Reveal
                  key={service.id}
                  delay={Math.min(index * 45, 220)}
                  variant="fade"
                >
                  <div className="service-row">
                    <span className="service-row__num">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="service-row__content">
                      <div className="service-row__header">
                        <h3 className="service-row__title">{service.title}</h3>
                        <span className="service-row__tag">
                          {service.discipline}
                        </span>
                      </div>
                      <p className="body-copy">{service.summary}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            {discSec.content.showContactBlock !== false && (
              <div className="archive-notice" style={{ marginTop: '4rem' }}>
                <span className="eyebrow">
                  {discSec.content.contactEyebrow || 'Atelier Address'}
                </span>
                <h2 className="archive-notice__title">
                  {discSec.content.contactTitle}
                </h2>
                <p className="body-copy">
                  {contact.address || STUDIO_INFO.location.fullAddress} ·{' '}
                  <a
                    href={normalizeTelHref(contact.phone)}
                    className="phone-number"
                    style={{ fontSize: '0.95rem', color: 'var(--accent-champagne)' }}
                  >
                    {contact.phone || STUDIO_INFO.contact.phoneDisplay}
                  </a>
                  {contact.openingHours ? ` · ${contact.openingHours}` : ''}
                </p>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    marginTop: '0.5rem',
                  }}
                >
                  <Link
                    to={discSec.content.contactCtaLink || '/contact'}
                    className="btn btn--primary"
                  >
                    {discSec.content.contactCtaLabel || 'Book a Studio Visit'}
                  </Link>
                  <Link to="/director" className="btn">
                    Meet the Photographer · Sanjay →
                  </Link>
                  <Link to="/services" className="btn">
                    All 11 Services →
                  </Link>
                  <Link to="/areas-we-serve" className="btn">
                    Areas We Serve in Haryana →
                  </Link>
                  {contact.referenceWebsite && (
                    <a
                      href={contact.referenceWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn"
                    >
                      Official Reference Profile ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
