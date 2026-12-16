import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildResponsiveImageSources } from '../config/seo';
import { STUDIO_INFO } from '../config/studio';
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
  getHeroMedia,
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

export default function HomePage() {
  const [heroMedia, setHeroMedia] = useState(HERO_PLACEHOLDER);
  const [introDiptych] = useState(HOME_INTRO_DIPTYCH);
  const [featuredAlbum, setFeaturedAlbum] = useState(
    () => WEDDING_ALBUMS.find((a) => a.featured) || WEDDING_ALBUMS[0]
  );
  const [stories, setStories] = useState(FEATURED_STORIES_PLACEHOLDERS);
  const [philosophyPhoto] = useState(PHILOSOPHY_EMOTION_PHOTO);
  const [featuredFilm, setFeaturedFilm] = useState(
    () => FILM_PLACEHOLDERS.find((f) => f.featured) || FILM_PLACEHOLDERS[0]
  );
  const [studioPhoto] = useState(HOME_STUDIO_PHOTO);
  const [services, setServices] = useState(STUDIO_INFO.services);
  const [testimonials] = useState(VERIFIED_TESTIMONIALS);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [activeFilm, setActiveFilm] = useState(null);
  const heroSectionRef = useRef(null);
  const heroParallaxRef = useRef(null);

  useEffect(() => {
    if (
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
  }, []);

  const loadHomeContent = useCallback(() => {
    let mounted = true;
    setLoadError(null);

    Promise.all([
      getHeroMedia(),
      getFeaturedAlbum(),
      getFeaturedStories(),
      getFeaturedFilm(),
      getStudioServices(),
    ])
      .then(([hero, leadAlbumRes, storyRes, leadFilmRes, servicesRes]) => {
        if (!mounted) return;
        setHeroMedia(hero);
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

  const heroSources = heroMedia
    ? buildResponsiveImageSources(heroMedia.src, { widths: [520, 920, 1680] })
    : null;

  return (
    <>
      <PageMeta
        title="Wedding Photographer in Charkhi Dadri"
        description={`${STUDIO_INFO.displayName} is a candid wedding photographer and cinematic wedding films studio in Charkhi Dadri, Haryana, serving Bhiwani, Rohtak, Hisar, Jhajjar, and Delhi NCR.`}
      />

      {/* HERO */}
      <section ref={heroSectionRef} className="hero" aria-label="Introduction">
        <div className="hero__media">
          <div ref={heroParallaxRef} className="hero__media-parallax">
            {heroMedia && (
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
                  src={heroSources?.fallbackSrc || heroMedia.src}
                  alt={heroMedia.alt}
                  width={1680}
                  height={1111}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  onError={(e) => {
                    if (
                      heroMedia.fallbackSrc &&
                      e.currentTarget.src !== heroMedia.fallbackSrc
                    ) {
                      e.currentTarget.src = heroMedia.fallbackSrc;
                    }
                  }}
                />
              </picture>
            )}
          </div>
        </div>
        <div className="hero__scrim" aria-hidden="true" />

        <div className="container hero__content">
          <div className="hero__grid">
            <div>
              <span className="eyebrow hero__eyebrow-in">
                {STUDIO_INFO.name}
              </span>
              <h1 className="heading-hero hero__title">
                <span className="hero__line-mask">
                  <span className="hero__line hero__line--1">
                    We capture what words
                  </span>
                </span>
                <span className="hero__line-mask">
                  <span className="hero__line hero__line--2 italic-accent">
                    cannot express.
                  </span>
                </span>
              </h1>
              <p className="hero__tagline hero__tagline-in">
                {STUDIO_INFO.extendedCategory} · {STUDIO_INFO.location.city},{' '}
                {STUDIO_INFO.location.state}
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
              <p className="lead">
                Weddings photographed and filmed with patience, natural light,
                and respect for every family ritual.
              </p>

              <div className="hero__actions">
                <Link to="/portfolio" className="btn btn--primary">
                  Explore Our Work
                </Link>
                <Link to="/films" className="btn">
                  Watch Films
                </Link>
              </div>

              {heroMedia?.isPlaceholder && (
                <span className="hero__placeholder-note">
                  {heroMedia.placeholderLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: Visual Introduction to the Studio */}
      <section id="studio-visual-intro" className="section surface-ivory">
        <div className="container">
          <div className="intro-diptych">
            <Reveal>
              <div className="intro-diptych__copy">
                <span className="eyebrow">I · The Quiet Before</span>
                <h2 className="heading-xl">
                  Before the courtyard{' '}
                  <span className="italic-accent">fills.</span>
                </h2>
                <p className="lead">
                  A wedding reveals itself in the pauses between celebrations —
                  hands fastening heirloom bangles, whispered blessings at dawn,
                  warm light settling across fresh garlands.
                </p>
                <p className="body-copy">
                  We work as quiet observers beside your family, letting
                  moments unfold naturally rather than forcing them into poses.
                </p>
                <Link to="/portfolio" className="link-editorial">
                  View All Stories →
                </Link>
              </div>
            </Reveal>

            <div className="intro-diptych__visuals">
              {introDiptych.map((frame, idx) => (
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
                    sizes="(max-width: 640px) 92vw, 30vw"
                    isPlaceholder={frame.isPlaceholder}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Dominant Featured Wedding + Curated Collection */}
      <section className="section surface-obsidian">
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
                eyebrow="II · Selected Wedding Portfolio"
                title="Featured story &"
                italicWord="curated plates"
              />
              <Link to="/portfolio" className="link-editorial">
                View All Stories →
              </Link>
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
                    {String(featuredAlbum.photos.length).padStart(2, '0')} Curated
                    Plates {featuredAlbum.filmId ? '· Includes Film' : ''}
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

      {/* SECTION 3: Photography Philosophy & Human Emotions */}
      <section className="section surface-ivory">
        <div className="container">
          <div className="philosophy-split">
            <Reveal variant="clip">
              {philosophyPhoto && (
                <EditorialFrame
                  src={philosophyPhoto.src}
                  fallbackSrc={philosophyPhoto.fallbackSrc}
                  alt={philosophyPhoto.alt}
                  title={philosophyPhoto.title}
                  meta={philosophyPhoto.meta}
                  aspectRatio={philosophyPhoto.aspectRatio}
                  isPlaceholder={philosophyPhoto.isPlaceholder}
                />
              )}
            </Reveal>

            <Reveal delay={110} variant="fade">
              <div style={{ display: 'grid', gap: '2rem' }}>
                <span className="eyebrow">III · Human Presence</span>
                <blockquote className="philosophy-quote">
                  “The glance across the mandap, a father’s quiet pride, laughter
                  shared between sisters — those are the frames a family keeps.”
                </blockquote>

                <div className="philosophy-notes">
                  <div>
                    <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>
                      Honest Color &amp; Light
                    </h3>
                    <p className="body-copy">
                      Every photograph is toned gently so natural skin, woven
                      silk, and evening candlelight remain faithful to the day.
                    </p>
                  </div>
                  <div>
                    <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>
                      Unforced Rhythm
                    </h3>
                    <p className="body-copy">
                      Calm direction during portraits, and quiet stillness while
                      sacred rituals unfold.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SECTION 4: Featured Cinematic Wedding Film */}
      <section className="section surface-charcoal">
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
                eyebrow="IV · Motion &amp; Sound"
                title="Featured cinematic"
                italicWord="film"
                description="Built around spoken vows, room acoustics, and unhurried pacing. Watch our screening preview below."
              />
              <Link to="/films" className="link-editorial">
                All Films &amp; Teasers →
              </Link>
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

      {/* SECTION 5: Studio Introduction */}
      <section className="section surface-linen">
        <div className="container">
          <div className="studio-split">
            <Reveal>
              <div style={{ display: 'grid', gap: '1.45rem', justifyItems: 'start' }}>
                <span className="eyebrow">V · The Studio</span>
                <h2 className="heading-xl">
                  Chitrakala Production,{' '}
                  <span className="italic-accent">
                    {STUDIO_INFO.location.city}.
                  </span>
                </h2>
                <p className="lead">
                  Based at {STUDIO_INFO.location.fullAddress}, our wedding
                  photography studio serves families across Charkhi Dadri,
                  Bhiwani, Rohtak, Hisar, Jhajjar, Haryana, and Delhi NCR.
                </p>
                <p className="body-copy">
                  Still photographers and filmmakers work from a shared visual
                  sensibility so your album and film feel part of the same
                  story.
                </p>

                <div className="disciplines-compact" style={{ width: '100%' }}>
                  {services.map((service) => (
                    <div key={service.id} className="disciplines-compact__item">
                      <span className="disciplines-compact__title">
                        {service.title}
                      </span>
                      <span className="disciplines-compact__tag">
                        {service.discipline}
                      </span>
                    </div>
                  ))}
                </div>

                <Link
                  to="/about"
                  className="btn btn--dark"
                  style={{ marginTop: '0.5rem' }}
                >
                  Read About The Studio
                </Link>
              </div>
            </Reveal>

            <Reveal delay={110} variant="clip">
              {studioPhoto && (
                <EditorialFrame
                  src={studioPhoto.src}
                  fallbackSrc={studioPhoto.fallbackSrc}
                  alt={studioPhoto.alt}
                  title={studioPhoto.title}
                  meta={studioPhoto.meta}
                  aspectRatio={studioPhoto.aspectRatio}
                  isPlaceholder={studioPhoto.isPlaceholder}
                />
              )}
            </Reveal>
          </div>
        </div>
      </section>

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
                <blockquote key={t.id} className="pillar-card" style={{ margin: 0 }}>
                  <p className="lead">“{t.quote}”</p>
                  <footer className="eyebrow">{t.author}</footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 6: Booking Invitation */}
      <section className="section surface-obsidian">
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
              <span className="eyebrow">VI · Reservations</span>
              <h2 className="heading-xl">
                Tell us about your{' '}
                <span className="italic-accent">celebration.</span>
              </h2>
              <p className="lead" style={{ maxWidth: '44ch' }}>
                We welcome conversations in person in{' '}
                {STUDIO_INFO.location.city}, by telephone, or on WhatsApp to
                talk through your wedding dates.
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
                <Link to="/contact" className="btn btn--primary">
                  Begin a Conversation
                </Link>
                <a
                  href={STUDIO_INFO.contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--whatsapp"
                >
                  WhatsApp Studio
                </a>
                <a href={STUDIO_INFO.contact.phoneHref} className="btn">
                  {STUDIO_INFO.contact.phoneDisplay}
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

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
