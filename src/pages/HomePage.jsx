import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  normalizeTelHref,
  normalizeWhatsappHref,
} from '../config/cmsDefaults.js';
import { buildResponsiveImageSources, publicAsset } from '../config/seo';
import { STUDIO_INFO } from '../config/studio';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import {
  FEATURED_STORIES_PLACEHOLDERS,
  FILM_PLACEHOLDERS,
  HERO_PLACEHOLDER,
  HOME_INTRO_DIPTYCH,
  HOME_STUDIO_PHOTO,
  PHILOSOPHY_EMOTION_PHOTO,
  VERIFIED_TESTIMONIALS,
  WEDDING_ALBUMS,
} from '../data/placeholderMedia';
import {
  getFeaturedAlbum,
  getFeaturedFilm,
  getFeaturedStories,
  getStudioServices,
} from '../services/mediaRepository';
import EditorialFrame from '../components/media/EditorialFrame';
import FilmPreviewFrame from '../components/media/FilmPreviewFrame';
import DataStateNotice from '../components/ui/DataStateNotice';
import EditorialDivider from '../components/ui/EditorialDivider';
import LightboxModal from '../components/ui/LightboxModal';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import SectionHeader from '../components/ui/SectionHeader';
import VideoModal from '../components/ui/VideoModal';

function renderCtaLink(toOrHref, label, className) {
  if (!label) return null;
  if (/^https?:\/\//i.test(toOrHref || '')) {
    return (
      <a
        href={toOrHref}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {label}
      </a>
    );
  }
  return (
    <Link to={toOrHref || '/'} className={className}>
      {label}
    </Link>
  );
}

export default function HomePage() {
  const { cms } = useSiteContent();
  const [featuredAlbum, setFeaturedAlbum] = useState(
    () => WEDDING_ALBUMS.find((a) => a.featured) || WEDDING_ALBUMS[0]
  );
  const [stories, setStories] = useState(FEATURED_STORIES_PLACEHOLDERS);
  const [featuredFilm, setFeaturedFilm] = useState(
    () => FILM_PLACEHOLDERS.find((f) => f.featured) || FILM_PLACEHOLDERS[0]
  );
  const [services, setServices] = useState(STUDIO_INFO.services);
  const [testimonials] = useState(VERIFIED_TESTIMONIALS);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [activeFilm, setActiveFilm] = useState(null);
  const heroSectionRef = useRef(null);
  const heroParallaxRef = useRef(null);

  const parallaxAllowed =
    cms?.animations?.enabled !== false &&
    cms?.animations?.parallaxEnabled !== false;

  useEffect(() => {
    if (!parallaxAllowed && heroParallaxRef.current) {
      heroParallaxRef.current.style.transform = '';
      return undefined;
    }

    if (
      !parallaxAllowed ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches ||
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
    ) {
      return undefined;
    }

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const sectionEl = heroSectionRef.current;
      const mediaEl = heroParallaxRef.current;
      if (!sectionEl || !mediaEl) return;

      const heroHeight = sectionEl.offsetHeight || window.innerHeight;
      const scrolled = window.scrollY;
      if (scrolled > heroHeight * 1.2) return;

      const shift = Math.min(Math.max(scrolled * 0.1, 0), 32);
      mediaEl.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [parallaxAllowed]);

  const loadHomeContent = useCallback(() => {
    let mounted = true;
    setLoadError(null);

    Promise.all([
      getFeaturedAlbum(),
      getFeaturedStories(),
      getFeaturedFilm(),
      getStudioServices(),
    ])
      .then(([leadAlbumRes, storyRes, leadFilmRes, servicesRes]) => {
        if (!mounted) return;
        if (leadAlbumRes.data) setFeaturedAlbum(leadAlbumRes.data);
        if (storyRes.data && storyRes.data.length > 0) {
          setStories(storyRes.data);
        }
        if (leadFilmRes.data) setFeaturedFilm(leadFilmRes.data);
        if (servicesRes.data && servicesRes.data.length > 0) {
          setServices(servicesRes.data);
        }

        const firstError =
          leadAlbumRes.error || storyRes.error || leadFilmRes.error;
        setLoadError(firstError || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setLoadError(err?.message || 'Unable to load studio content.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return loadHomeContent();
  }, [loadHomeContent]);

  const sections = (cms?.homeSections || [])
    .filter((sec) => sec.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const contact = cms?.contact || {};
  const branding = cms?.branding || {};

  const renderSection = (sec) => {
    const c = sec.content || {};

    switch (sec.sectionKey) {
      case 'hero': {
        const heroImgUrl = publicAsset(c.imageUrl || HERO_PLACEHOLDER.src);
        const heroSources = buildResponsiveImageSources(heroImgUrl, {
          widths: [520, 920, 1680],
        });

        return (
          <section
            key={sec.sectionKey}
            ref={heroSectionRef}
            className="hero"
            aria-label="Introduction"
          >
            <div className="hero__media">
              <div ref={heroParallaxRef} className="hero__media-parallax">
                <picture>
                  {heroSources?.avifSrcSet && (
                    <source
                      type="image/avif"
                      srcSet={heroSources.avifSrcSet}
                      sizes="100vw"
                    />
                  )}
                  {heroSources?.webpSrcSet && (
                    <source
                      type="image/webp"
                      srcSet={heroSources.webpSrcSet}
                      sizes="100vw"
                    />
                  )}
                  <img
                    src={heroSources?.fallbackSrc || heroImgUrl}
                    alt={c.imageAlt || HERO_PLACEHOLDER.alt}
                    width={1680}
                    height={1111}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    onError={(e) => {
                      if (
                        HERO_PLACEHOLDER.fallbackSrc &&
                        e.currentTarget.src !== HERO_PLACEHOLDER.fallbackSrc
                      ) {
                        e.currentTarget.src = HERO_PLACEHOLDER.fallbackSrc;
                      }
                    }}
                  />
                </picture>
              </div>
            </div>
            <div className="hero__scrim" aria-hidden="true" />

            <div className="container hero__content">
              <div className="hero__grid">
                <div>
                  <span className="eyebrow hero__eyebrow-in">
                    {c.eyebrow || STUDIO_INFO.name}
                  </span>
                  <h1 className="heading-hero hero__title">
                    <span className="hero__line-mask">
                      <span className="hero__line hero__line--1">
                        {c.titleLine1 || 'We capture what words'}
                      </span>
                    </span>
                    {c.titleItalic && (
                      <span className="hero__line-mask">
                        <span className="hero__line hero__line--2 italic-accent">
                          {c.titleItalic}
                        </span>
                      </span>
                    )}
                  </h1>
                  <p className="hero__tagline hero__tagline-in">
                    {c.tagline ||
                      `${STUDIO_INFO.extendedCategory} · ${STUDIO_INFO.location.city}, ${STUDIO_INFO.location.state}`}
                  </p>

                  <a
                    href="#studio-visual-intro"
                    className="hero__scroll hero__scroll-in"
                  >
                    <span className="hero__scroll-track" aria-hidden="true">
                      <span className="hero__scroll-drop" />
                    </span>
                    <span>Scroll to Explore</span>
                  </a>
                </div>

                <div className="hero__aside hero__aside-in">
                  <p className="lead">{c.lead}</p>

                  <div className="hero__actions">
                    {renderCtaLink(
                      c.primaryCtaLink || '/portfolio',
                      c.primaryCtaLabel || 'Explore Our Work',
                      'btn btn--primary'
                    )}
                    {renderCtaLink(
                      c.secondaryCtaLink || '/films',
                      c.secondaryCtaLabel || 'Watch Films',
                      'btn'
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'intro_diptych': {
        const frames = [
          {
            id: 'intro-1',
            src: publicAsset(c.image1Url || HOME_INTRO_DIPTYCH[0].src),
            fallbackSrc: HOME_INTRO_DIPTYCH[0].fallbackSrc,
            alt: c.image1Title || HOME_INTRO_DIPTYCH[0].alt,
            title: c.image1Title || HOME_INTRO_DIPTYCH[0].title,
            meta: c.image1Meta || HOME_INTRO_DIPTYCH[0].meta,
            aspectRatio: '3/2',
          },
          {
            id: 'intro-2',
            src: publicAsset(c.image2Url || HOME_INTRO_DIPTYCH[1].src),
            fallbackSrc: HOME_INTRO_DIPTYCH[1].fallbackSrc,
            alt: c.image2Title || HOME_INTRO_DIPTYCH[1].alt,
            title: c.image2Title || HOME_INTRO_DIPTYCH[1].title,
            meta: c.image2Meta || HOME_INTRO_DIPTYCH[1].meta,
            aspectRatio: '4/5',
          },
        ];

        return (
          <section
            key={sec.sectionKey}
            id="studio-visual-intro"
            className="section surface-ivory"
          >
            <div className="container">
              <div className="intro-diptych">
                <Reveal>
                  <div className="intro-diptych__copy">
                    <span className="eyebrow">{c.eyebrow}</span>
                    <h2 className="heading-xl">
                      {c.title}{' '}
                      {c.italicWord && (
                        <span className="italic-accent">{c.italicWord}</span>
                      )}
                    </h2>
                    {c.lead && <p className="lead">{c.lead}</p>}
                    {c.body && <p className="body-copy">{c.body}</p>}
                    {renderCtaLink(
                      c.ctaLink || '/portfolio',
                      c.ctaLabel || 'View All Stories →',
                      'link-editorial'
                    )}
                  </div>
                </Reveal>

                <div className="intro-diptych__visuals">
                  {frames.map((frame, idx) => (
                    <Reveal
                      key={frame.id}
                      delay={idx * 110}
                      variant={idx === 0 ? 'clip' : 'soft'}
                    >
                      <EditorialFrame
                        src={frame.src}
                        fallbackSrc={frame.fallbackSrc}
                        alt={frame.alt}
                        title={frame.title}
                        meta={frame.meta}
                        aspectRatio={frame.aspectRatio}
                        eager
                        priority={idx === 0}
                        sizes="(max-width: 640px) 92vw, 30vw"
                      />
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'featured_portfolio':
        return (
          <section key={sec.sectionKey} className="section surface-obsidian">
            <div className="container">
              <Reveal>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    gap: '1.5rem',
                    marginBottom: '2.75rem',
                  }}
                >
                  <SectionHeader
                    eyebrow={c.eyebrow}
                    title={c.title}
                    italicWord={c.italicWord}
                  />
                  {renderCtaLink(
                    c.ctaLink || '/portfolio',
                    c.ctaLabel || 'View All Stories →',
                    'link-editorial'
                  )}
                </div>
              </Reveal>

              {loadError && (
                <DataStateNotice
                  eyebrow="Connection Notice"
                  title="Unable to reach studio archive"
                  message={loadError}
                  onRetry={loadHomeContent}
                />
              )}

              {featuredAlbum && (
                <Reveal variant="clip">
                  <div className="featured-album-panel">
                    <Link
                      to={`/portfolio/${featuredAlbum.slug}`}
                      data-cursor="Story"
                    >
                      <EditorialFrame
                        src={featuredAlbum.coverImage.thumbnailSrc}
                        fallbackSrc={featuredAlbum.coverImage.fallbackSrc}
                        alt={featuredAlbum.coverImage.alt}
                        aspectRatio="3/2"
                        sizes="(max-width: 920px) 92vw, 56vw"
                        isPlaceholder={featuredAlbum.isPlaceholder}
                      />
                    </Link>

                    <div className="featured-album-panel__copy">
                      <span className="eyebrow">
                        Featured Wedding · {featuredAlbum.category}
                      </span>
                      <h3 className="heading-lg">{featuredAlbum.title}</h3>
                      <p className="body-copy">{featuredAlbum.description}</p>
                      <span
                        style={{
                          fontSize: 'var(--text-xs)',
                          letterSpacing: '0.18em',
                          textTransform: 'uppercase',
                          color: 'var(--accent-champagne)',
                        }}
                      >
                        {String(featuredAlbum.photos.length).padStart(2, '0')}{' '}
                        Curated Plates{' '}
                        {featuredAlbum.filmId ? '· Includes Film' : ''}
                      </span>
                      <Link
                        to={`/portfolio/${featuredAlbum.slug}`}
                        className="btn btn--primary"
                      >
                        Open Wedding Story
                      </Link>
                    </div>
                  </div>
                </Reveal>
              )}

              <div className="stories-asymmetric">
                {loading
                  ? [0, 1, 2, 3].map((slot) => (
                      <div
                        key={slot}
                        className={`editorial-skeleton story-slot--${slot} ${
                          slot === 0 || slot === 3
                            ? 'editorial-frame--ratio-3-2'
                            : 'editorial-frame--ratio-4-5'
                        }`}
                      />
                    ))
                  : stories.map((story, idx) => (
                      <Reveal
                        key={story.id}
                        delay={idx * 85}
                        variant={idx % 2 === 0 ? 'clip' : 'soft'}
                        className={`story-slot--${idx}`}
                      >
                        <EditorialFrame
                          src={story.src}
                          fallbackSrc={story.fallbackSrc}
                          alt={story.alt}
                          title={story.title}
                          meta={story.subtitle}
                          subcaption={story.caption}
                          aspectRatio={story.aspectRatio}
                          isPlaceholder={story.isPlaceholder}
                          onSelect={() => setLightboxIndex(idx)}
                        />
                      </Reveal>
                    ))}
              </div>
            </div>
          </section>
        );

      case 'philosophy':
        return (
          <section key={sec.sectionKey} className="section surface-ivory">
            <div className="container">
              <div className="philosophy-split">
                <Reveal variant="clip">
                  <EditorialFrame
                    src={publicAsset(
                      c.imageUrl || PHILOSOPHY_EMOTION_PHOTO.src
                    )}
                    fallbackSrc={PHILOSOPHY_EMOTION_PHOTO.fallbackSrc}
                    alt={c.imageTitle || PHILOSOPHY_EMOTION_PHOTO.alt}
                    title={c.imageTitle || PHILOSOPHY_EMOTION_PHOTO.title}
                    meta={c.imageMeta || PHILOSOPHY_EMOTION_PHOTO.meta}
                    aspectRatio="4/5"
                  />
                </Reveal>

                <Reveal delay={110} variant="fade">
                  <div style={{ display: 'grid', gap: '2rem' }}>
                    <span className="eyebrow">{c.eyebrow}</span>
                    <blockquote className="philosophy-quote">
                      {c.quote}
                    </blockquote>

                    <div className="philosophy-notes">
                      <div>
                        <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>
                          {c.note1Title}
                        </h3>
                        <p className="body-copy">{c.note1Body}</p>
                      </div>
                      <div>
                        <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>
                          {c.note2Title}
                        </h3>
                        <p className="body-copy">{c.note2Body}</p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>
        );

      case 'featured_film':
        return (
          <section key={sec.sectionKey} className="section surface-charcoal">
            <div className="container">
              <Reveal>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    gap: '1.5rem',
                    marginBottom: '2.75rem',
                  }}
                >
                  <SectionHeader
                    eyebrow={c.eyebrow}
                    title={c.title}
                    italicWord={c.italicWord}
                    description={c.description}
                  />
                  {renderCtaLink(
                    c.ctaLink || '/films',
                    c.ctaLabel || 'All Films & Teasers →',
                    'link-editorial'
                  )}
                </div>
              </Reveal>

              {featuredFilm && (
                <Reveal variant="clip">
                  <FilmPreviewFrame
                    film={featuredFilm}
                    featured
                    cinemaWide
                    onOpen={setActiveFilm}
                  />
                </Reveal>
              )}
            </div>
          </section>
        );

      case 'studio_services':
        return (
          <section key={sec.sectionKey} className="section surface-linen">
            <div className="container">
              <div className="studio-split">
                <Reveal>
                  <div
                    style={{
                      display: 'grid',
                      gap: '1.45rem',
                      justifyItems: 'start',
                    }}
                  >
                    <span className="eyebrow">{c.eyebrow}</span>
                    <h2 className="heading-xl">
                      {c.title}{' '}
                      {c.italicWord && (
                        <span className="italic-accent">{c.italicWord}</span>
                      )}
                    </h2>
                    {c.lead && <p className="lead">{c.lead}</p>}
                    {c.body && <p className="body-copy">{c.body}</p>}

                    <div
                      className="disciplines-compact"
                      style={{ width: '100%' }}
                    >
                      {services.map((service) => {
                        const titleLower = (service.title || '').toLowerCase();
                        const serviceTarget = titleLower.includes('pre-wedding')
                          ? '/services/pre-wedding-photography'
                          : titleLower.includes('ring') || titleLower.includes('engagement')
                            ? '/services/ring-ceremony-photography'
                            : titleLower.includes('baby')
                              ? '/services/baby-shoot'
                              : titleLower.includes('portrait')
                                ? '/services/portrait-photography'
                                : titleLower.includes('film')
                                  ? '/films'
                                  : '/services/wedding-photography';

                        return (
                          <Link
                            key={service.id}
                            to={serviceTarget}
                            className="disciplines-compact__item"
                          >
                            <span className="disciplines-compact__title">
                              {service.title}
                            </span>
                            <span className="disciplines-compact__tag">
                              {service.discipline}
                            </span>
                          </Link>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem' }}>
                      {renderCtaLink(
                        c.ctaLink || '/about',
                        c.ctaLabel || 'Read About The Studio',
                        'btn btn--dark'
                      )}
                      <Link to="/services" className="link-editorial">
                        All 11 Services →
                      </Link>
                      <Link to="/areas-we-serve" className="link-editorial">
                        Haryana Areas →
                      </Link>
                    </div>
                  </div>
                </Reveal>

                <Reveal delay={110} variant="clip">
                  <EditorialFrame
                    src={publicAsset(c.imageUrl || HOME_STUDIO_PHOTO.src)}
                    fallbackSrc={HOME_STUDIO_PHOTO.fallbackSrc}
                    alt={c.imageTitle || HOME_STUDIO_PHOTO.alt}
                    title={c.imageTitle || HOME_STUDIO_PHOTO.title}
                    meta={c.imageMeta || HOME_STUDIO_PHOTO.meta}
                    aspectRatio="4/5"
                  />
                </Reveal>
              </div>
            </div>
          </section>
        );

      case 'booking_cta':
        return (
          <section key={sec.sectionKey} className="section surface-obsidian">
            <div
              className="container container--narrow"
              style={{ textAlign: 'center' }}
            >
              <Reveal variant="soft">
                <div
                  style={{
                    display: 'grid',
                    gap: '1.5rem',
                    justifyItems: 'center',
                  }}
                >
                  <EditorialDivider compact />
                  <span className="eyebrow">{c.eyebrow}</span>
                  <h2 className="heading-xl">
                    {c.title}{' '}
                    {c.italicWord && (
                      <span className="italic-accent">{c.italicWord}</span>
                    )}
                  </h2>
                  <p className="lead" style={{ maxWidth: '44ch' }}>
                    {c.lead}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                      gap: '1rem',
                      marginTop: '0.5rem',
                    }}
                  >
                    {renderCtaLink(
                      c.primaryCtaLink || '/contact',
                      c.primaryCtaLabel || 'Begin a Conversation',
                      'btn btn--primary'
                    )}
                    {c.showWhatsapp !== false && (
                      <a
                        href={normalizeWhatsappHref(contact.whatsappNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--whatsapp"
                      >
                        WhatsApp Studio
                      </a>
                    )}
                    {contact.instagram && (
                      <a
                        href={contact.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn"
                      >
                        Instagram ↗
                      </a>
                    )}
                    {c.showPhone !== false && (
                      <a
                        href={normalizeTelHref(contact.phone)}
                        className="btn btn--phone"
                      >
                        {contact.phone || STUDIO_INFO.contact.phoneDisplay}
                      </a>
                    )}
                  </div>
                </div>
              </Reveal>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <PageMeta
        pageKey="home"
        title="Wedding Photographer in Charkhi Dadri"
        description={`${branding.displayName || STUDIO_INFO.displayName} is a candid wedding photographer and cinematic wedding films studio in Charkhi Dadri, Haryana, serving Bhiwani, Rohtak, Hisar, Jhajjar, and Delhi NCR.`}
      />

      {sections.map((sec) => renderSection(sec))}

      {testimonials.length > 0 && (
        <section className="section surface-charcoal">
          <div className="container">
            <Reveal>
              <SectionHeader
                eyebrow="Notes"
                title="Words from"
                italicWord="our families"
              />
            </Reveal>
            <div className="pillars-grid" style={{ marginTop: '2.5rem' }}>
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className="pillar-card"
                  style={{ margin: 0 }}
                >
                  <p className="lead">“{t.quote}”</p>
                  <footer className="eyebrow">{t.author}</footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      <LightboxModal
        items={stories}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(-1)}
      />

      <VideoModal film={activeFilm} onClose={() => setActiveFilm(null)} />
    </>
  );
}
