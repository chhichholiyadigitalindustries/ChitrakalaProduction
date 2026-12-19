import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buildStudioMediaSources, publicAsset } from '../config/seo.js';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import EditorialFrame from '../components/media/EditorialFrame';
import EditorialDivider from '../components/ui/EditorialDivider';
import LightboxModal from '../components/ui/LightboxModal';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import SectionHeader from '../components/ui/SectionHeader';

function resolveFullCertificateUrl(rawUrl) {
  const normalized = publicAsset(rawUrl);
  const studio = buildStudioMediaSources(normalized);
  return studio?.fullWebp || normalized;
}

export default function DirectorPage() {
  const { cms } = useSiteContent();
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const sections = cms?.directorSections || [];
  const sectionMap = Object.fromEntries(
    sections.map((s) => [s.sectionKey, s])
  );

  const introSec = sectionMap.director_intro;
  const eduSec = sectionMap.director_education;
  const achSec = sectionMap.director_achievement;
  const certSec = sectionMap.director_certificates;

  const intro = introSec?.content || {};
  const edu = eduSec?.content || {};
  const ach = achSec?.content || {};
  const certGallery = certSec?.content || {};

  const bioParagraphs = [
    intro.bio1,
    intro.bio2,
    intro.bio3,
    intro.bio4,
    intro.bio5,
  ].filter((p) => typeof p === 'string' && p.trim().length > 0);

  const verifiedCertificates = [];
  if (eduSec?.visible !== false && edu.certificateUrl) {
    verifiedCertificates.push({
      id: 'sanjay-aaft-diploma',
      thumbnailSrc: publicAsset(edu.certificateUrl),
      fullSrc: resolveFullCertificateUrl(edu.certificateUrl),
      title:
        edu.certificateTitle ||
        'AAFT Post Graduate Diploma Programme in Photography',
      meta: edu.certificateMeta || `${edu.duration || 'March 2024 – March 2025'}`,
      caption:
        edu.certificateCaption ||
        `${edu.qualification || 'Post Graduate Diploma Programme in Photography'} — ${edu.institution || 'Asian Academy of Film & Television (AAFT)'}.`,
      alt: `${edu.certificateTitle || 'AAFT Post Graduate Diploma certificate'} issued to ${intro.directorName || 'Sanjay'}`,
    });
  }

  if (achSec?.visible !== false && ach.certificateUrl) {
    verifiedCertificates.push({
      id: 'sanjay-aaft-award',
      thumbnailSrc: publicAsset(ach.certificateUrl),
      fullSrc: resolveFullCertificateUrl(ach.certificateUrl),
      title:
        ach.certificateTitle ||
        "AAFT Dean's Appreciation Letter — Best Student",
      meta: ach.certificateMeta || `${ach.session || '120th Batch (2024–25)'}`,
      caption:
        ach.certificateCaption ||
        `${ach.achievement || 'Best Student – PG Diploma in Still Photography'} — ${ach.institution || 'Asian Academy of Film & Television (AAFT)'}.`,
      alt: `${ach.certificateTitle || 'AAFT Best Student appreciation letter'} awarded to ${intro.directorName || 'Sanjay'}`,
    });
  }

  const openCertificateById = (id) => {
    const idx = verifiedCertificates.findIndex((item) => item.id === id);
    if (idx >= 0) setLightboxIndex(idx);
  };

  return (
    <>
      <PageMeta
        pageKey="director"
        title="Meet the Photographer — Sanjay | Director Profile"
        description="Meet Sanjay, founder and lead photographer of Chitrakala Production in Charkhi Dadri, Haryana. AAFT Post Graduate Diploma holder and Best Student in Still Photography."
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'The Studio', path: '/about' },
          { name: 'Meet the Photographer', path: '/director' },
        ]}
        ogImage={publicAsset(
          intro.portraitUrl || '/studio-media/full/sanjay-director.webp'
        )}
      />

      {/* Page Header */}
      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">{intro.eyebrow || 'Studio Director'}</span>
            <h1 className="heading-hero">
              {intro.title || 'Meet the'}{' '}
              {intro.italicWord && (
                <span className="italic-accent">{intro.italicWord}</span>
              )}
            </h1>
            <p className="lead">
              {intro.subtitle || 'The Vision Behind Chitrakala Production'}
            </p>
          </div>
        </div>
      </section>

      {/* Portrait & Biography */}
      {introSec?.visible !== false && (
        <section className="section surface-charcoal">
          <div className="container">
            <div className="director-intro-grid">
              <Reveal variant="clip" className="director-portrait-wrap">
                <EditorialFrame
                  src={publicAsset(
                    intro.portraitUrl || '/studio-media/thumb/sanjay-director.webp'
                  )}
                  alt={
                    intro.portraitAlt ||
                    'Sanjay, Photographer and Director at Chitrakala Production'
                  }
                  title={intro.directorName || 'Sanjay'}
                  meta={
                    intro.directorRole ||
                    'Founder & Lead Photographer · Chitrakala Production'
                  }
                  aspectRatio="2/3"
                  sizes="(max-width: 899px) 92vw, 38vw"
                  eager
                  priority
                />
              </Reveal>

              <Reveal delay={90}>
                <div className="director-bio">
                  <span className="eyebrow">
                    {intro.directorName || 'Sanjay'} ·{' '}
                    {intro.directorRole || 'Director, Chitrakala Production'}
                  </span>
                  <h2 className="heading-xl">
                    Storytelling grounded in{' '}
                    <span className="italic-accent">light &amp; honesty.</span>
                  </h2>

                  {bioParagraphs.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className={idx === 0 ? 'lead' : 'body-copy'}
                    >
                      {paragraph}
                    </p>
                  ))}

                  <div className="director-bio__signature">
                    <span
                      className="font-serif"
                      style={{
                        fontSize: '1.45rem',
                        color: 'var(--text-ivory)',
                        fontStyle: 'normal',
                      }}
                    >
                      — {intro.directorName || 'Sanjay'}
                    </span>
                    <span className="eyebrow">
                      {intro.directorRole ||
                        'Founder & Lead Photographer · Chitrakala Production'}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '1rem',
                      marginTop: '0.75rem',
                    }}
                  >
                    <Link to="/portfolio" className="btn btn--primary">
                      Explore Photography Portfolio
                    </Link>
                    <Link to="/contact" className="btn">
                      Enquire With the Studio
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* Photography Education */}
      {eduSec?.visible !== false && (
        <section className="section surface-ivory">
          <div className="container">
            <div className="director-credential-grid">
              <Reveal>
                <div className="director-credential-card">
                  <span className="eyebrow">
                    {edu.eyebrow || 'Education & Qualifications'}
                  </span>
                  <h2 className="heading-lg">
                    {edu.title || 'Formal study in'}{' '}
                    {edu.italicWord && (
                      <span className="italic-accent">{edu.italicWord}</span>
                    )}
                  </h2>

                  <div className="director-facts">
                    <div className="director-fact">
                      <span className="director-fact__label">Institution</span>
                      <span className="director-fact__value">
                        {edu.institution ||
                          'Asian Academy of Film & Television (AAFT)'}
                      </span>
                    </div>

                    <div className="director-fact">
                      <span className="director-fact__label">Qualification</span>
                      <span className="director-fact__value">
                        {edu.qualification ||
                          'Post Graduate Diploma Programme in Photography'}
                      </span>
                    </div>

                    <div className="director-fact">
                      <span className="director-fact__label">Duration</span>
                      <span className="director-fact__value">
                        {edu.duration || 'March 2024 – March 2025'}
                      </span>
                    </div>
                  </div>

                  {edu.note && <p className="body-copy">{edu.note}</p>}

                  {edu.certificateUrl && (
                    <div>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => openCertificateById('sanjay-aaft-diploma')}
                      >
                        Inspect Diploma Certificate ↗
                      </button>
                    </div>
                  )}
                </div>
              </Reveal>

              {edu.certificateUrl && (
                <Reveal delay={100} variant="soft" className="director-credential-media">
                  <EditorialFrame
                    src={publicAsset(edu.certificateUrl)}
                    alt={`${edu.certificateTitle || 'AAFT PG Diploma certificate'} issued to ${intro.directorName || 'Sanjay'}`}
                    title={
                      edu.certificateTitle ||
                      'AAFT Post Graduate Diploma Programme in Photography'
                    }
                    meta={edu.certificateMeta || 'Issued to Sanjay · Mar. 2024 – Mar. 2025'}
                    aspectRatio="3/4"
                    contain
                    hoverLabel="View Certificate"
                    sizes="(max-width: 859px) 92vw, 42vw"
                    onSelect={() => openCertificateById('sanjay-aaft-diploma')}
                  />
                </Reveal>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Recognition & Achievement */}
      {achSec?.visible !== false && (
        <section className="section surface-obsidian">
          <div className="container">
            <div className="director-credential-grid director-credential-grid--reverse">
              <Reveal>
                <div className="director-credential-card">
                  <span className="eyebrow">
                    {ach.eyebrow || 'Recognition & Achievement'}
                  </span>
                  <h2 className="heading-lg">
                    {ach.title || 'Honoured for creative'}{' '}
                    {ach.italicWord && (
                      <span className="italic-accent">{ach.italicWord}</span>
                    )}
                  </h2>

                  <div className="director-facts">
                    <div className="director-fact">
                      <span className="director-fact__label">Achievement</span>
                      <span className="director-fact__value">
                        {ach.achievement ||
                          'Best Student – PG Diploma in Still Photography'}
                      </span>
                    </div>

                    <div className="director-fact">
                      <span className="director-fact__label">Institution</span>
                      <span className="director-fact__value">
                        {ach.institution ||
                          'Asian Academy of Film & Television (AAFT)'}
                      </span>
                    </div>

                    <div className="director-fact">
                      <span className="director-fact__label">Session</span>
                      <span className="director-fact__value">
                        {ach.session || '120th Batch (2024–25)'}
                      </span>
                    </div>

                    <div className="director-fact">
                      <span className="director-fact__label">Date</span>
                      <span className="director-fact__value">
                        {ach.date || '10 March 2025'}
                      </span>
                    </div>
                  </div>

                  {ach.note && <p className="body-copy">{ach.note}</p>}

                  {ach.certificateUrl && (
                    <div>
                      <button
                        type="button"
                        className="btn btn--primary"
                        onClick={() => openCertificateById('sanjay-aaft-award')}
                      >
                        Inspect Appreciation Letter ↗
                      </button>
                    </div>
                  )}
                </div>
              </Reveal>

              {ach.certificateUrl && (
                <Reveal delay={100} variant="soft" className="director-credential-media">
                  <EditorialFrame
                    src={publicAsset(ach.certificateUrl)}
                    alt={`${ach.certificateTitle || 'AAFT Dean award letter'} issued to ${intro.directorName || 'Sanjay'}`}
                    title={
                      ach.certificateTitle ||
                      "AAFT Dean's Appreciation Letter — Best Student"
                    }
                    meta={ach.certificateMeta || 'Sanjay · 120th Batch · 10 March 2025'}
                    aspectRatio="3/4"
                    contain
                    hoverLabel="View Letter"
                    sizes="(max-width: 859px) 92vw, 42vw"
                    onSelect={() => openCertificateById('sanjay-aaft-award')}
                  />
                </Reveal>
              )}
            </div>

            <div style={{ marginTop: '3.5rem' }}>
              <EditorialDivider compact />
            </div>
          </div>
        </section>
      )}

      {/* Verified Certificate Gallery */}
      {certSec?.visible !== false && verifiedCertificates.length > 0 && (
        <section className="section surface-charcoal">
          <div className="container">
            <Reveal>
              <SectionHeader
                eyebrow={certGallery.eyebrow || 'Original Credentials'}
                title={certGallery.title || 'Verified Certificate'}
                italicWord={certGallery.italicWord || 'Gallery'}
                description={certGallery.description}
              />
            </Reveal>

            <div className="director-cert-gallery" style={{ marginTop: '2.75rem' }}>
              {verifiedCertificates.map((doc, idx) => (
                <Reveal
                  key={doc.id}
                  delay={idx * 90}
                  variant="soft"
                  className="director-cert-item"
                >
                  <EditorialFrame
                    src={doc.thumbnailSrc}
                    alt={doc.alt}
                    title={doc.title}
                    meta={doc.meta}
                    subcaption={doc.caption}
                    aspectRatio="3/4"
                    contain
                    hoverLabel="Click to Enlarge"
                    sizes="(max-width: 767px) 92vw, 44vw"
                    onSelect={() => setLightboxIndex(idx)}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <LightboxModal
        items={verifiedCertificates}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(-1)}
      />
    </>
  );
}
