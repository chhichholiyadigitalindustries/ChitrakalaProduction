import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { STUDIO_INFO } from '../config/studio';
import {
  getAboutGallery,
  getStudioCraftMedia,
  getStudioServices,
} from '../services/mediaRepository';
import EditorialFrame from '../components/media/EditorialFrame';
import EditorialDivider from '../components/ui/EditorialDivider';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import SectionHeader from '../components/ui/SectionHeader';

const CREATIVE_PILLARS = [
  {
    number: '01',
    title: 'Observational Eye',
    description:
      'We let rituals, laughter, and quiet family gestures unfold at their own pace without interrupting the ceremony.',
  },
  {
    number: '02',
    title: 'Composed Portraiture',
    description:
      'When we step aside for portraits, we look for clean geometry, natural daylight, and effortless stillness.',
  },
  {
    number: '03',
    title: 'Sound & Cinema',
    description:
      'Our films are shaped around real vows, ambient music, and natural pauses rather than rushed montages.',
  },
];

export default function AboutPage() {
  const [craftMedia, setCraftMedia] = useState(null);
  const [editorialGallery, setEditorialGallery] = useState([]);
  const [services, setServices] = useState(STUDIO_INFO.services);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      getStudioCraftMedia(),
      getAboutGallery(),
      getStudioServices(),
    ]).then(([craft, gallery, servicesRes]) => {
      if (!mounted) return;
      setCraftMedia(craft);
      setEditorialGallery(gallery);
      setServices(servicesRes.data || STUDIO_INFO.services);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      <PageMeta
        title="The Studio — Wedding Photography in Haryana"
        description={`Learn about ${STUDIO_INFO.displayName}, a wedding photography studio in Charkhi Dadri offering candid photography, bridal photography, pre-wedding photography, and wedding videography across Haryana and Delhi NCR.`}
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">Chapter I · The Studio</span>
            <h1 className="heading-hero">
              Seeing with{' '}
              <span className="italic-accent">quiet attention.</span>
            </h1>
            <p className="lead">
              {STUDIO_INFO.displayName} is an independent wedding photography and
              cinema house in {STUDIO_INFO.location.city},{' '}
              {STUDIO_INFO.location.state}, guided by one conviction: “
              {STUDIO_INFO.tagline}”
            </p>
          </div>
        </div>
      </section>

      {/* Studio Vision & Introduction */}
      <section className="section surface-charcoal">
        <div className="container">
          <div className="manifesto-grid">
            <Reveal variant="clip">
              {craftMedia && (
                <EditorialFrame
                  src={craftMedia.src}
                  fallbackSrc={craftMedia.fallbackSrc}
                  alt={craftMedia.alt}
                  aspectRatio={craftMedia.aspectRatio}
                  isPlaceholder={craftMedia.isPlaceholder}
                  title="Textiles, Light & Stillness"
                  meta="Studio Study · Placeholder"
                  eager
                />
              )}
            </Reveal>

            <Reveal delay={100}>
              <div className="manifesto-copy">
                <span className="eyebrow">Artistic Vision</span>
                <h2 className="heading-lg">
                  Photographs made to grow quieter and richer with age.
                </h2>
                <p className="body-copy">
                  An Indian wedding gathers decades of family history into a few
                  bright days. Instead of chasing passing trends or heavy visual
                  effects, we focus on clear light, faithful color, and human
                  presence.
                </p>
                <p className="body-copy">
                  From Paras Wali Gali in {STUDIO_INFO.location.city}, our team
                  documents intimate ceremonies, multi-day weddings, portraits,
                  and family milestones with the same care and discipline.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                  <Link to="/portfolio" className="btn btn--primary">
                    Explore Weddings
                  </Link>
                  <Link to="/films" className="btn">
                    Watch Films
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Philosophy & Storytelling */}
      <section className="section surface-ivory">
        <div className="container">
          <Reveal>
            <SectionHeader
              eyebrow="Craft & Storytelling"
              title="How each chapter is"
              italicWord="shaped"
            />
          </Reveal>

          <div
            className="pillars-grid pillars-grid--three"
            style={{ marginTop: '3.25rem' }}
          >
            {CREATIVE_PILLARS.map((pillar, index) => (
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
            {editorialGallery.map((frame, idx) => (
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
                  isPlaceholder={frame.isPlaceholder}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Disciplines */}
      <section className="section surface-obsidian">
        <div className="container">
          <Reveal>
            <SectionHeader
              eyebrow="Photography & Cinema"
              title="Nine ways we document"
              italicWord="your days"
              description="Still photography, traditional family coverage, cinema, and aerial perspectives coordinated seamlessly."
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

          <div className="archive-notice" style={{ marginTop: '4rem' }}>
            <span className="eyebrow">Atelier Address</span>
            <h2 className="archive-notice__title">
              Visit {STUDIO_INFO.displayName} in {STUDIO_INFO.location.city}
            </h2>
            <p className="body-copy">
              {STUDIO_INFO.location.fullAddress} ·{' '}
              {STUDIO_INFO.contact.phoneDisplay}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.5rem' }}>
              <Link to="/contact" className="btn btn--primary">
                Book a Studio Visit
              </Link>
              <a
                href={STUDIO_INFO.contact.referenceWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
              >
                Official Reference Profile ↗
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
