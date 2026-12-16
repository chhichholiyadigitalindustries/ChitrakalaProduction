import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAlbumBySlug } from '../services/mediaRepository';
import EditorialFrame from '../components/media/EditorialFrame';
import FilmPreviewFrame from '../components/media/FilmPreviewFrame';
import DataStateNotice from '../components/ui/DataStateNotice';
import LightboxModal from '../components/ui/LightboxModal';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import VideoModal from '../components/ui/VideoModal';

export default function AlbumDetailPage() {
  const { slug } = useParams();
  const [albumBundle, setAlbumBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [activeFilm, setActiveFilm] = useState(null);

  const loadAlbum = useCallback(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setLightboxIndex(-1);

    getAlbumBySlug(slug)
      .then((res) => {
        if (!mounted) return;
        setAlbumBundle(res.data || null);
        setError(res.error || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setAlbumBundle(null);
        setError(err?.message || 'Unable to load wedding story.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    return loadAlbum();
  }, [loadAlbum]);

  if (loading) {
    return (
      <>
        <PageMeta
          title="Wedding Story"
          description="Wedding album monograph by Chitrakala Production in Charkhi Dadri, Haryana."
        />
        <section className="album-hero surface-obsidian">
          <div className="container">
            <div
              className="editorial-skeleton editorial-frame--ratio-16-9"
              style={{ marginTop: '2rem' }}
            />
          </div>
        </section>
      </>
    );
  }

  if (error) {
    return (
      <section
        className="section surface-obsidian"
        style={{ paddingTop: 'calc(var(--header-height) + 4rem)' }}
      >
        <div className="container container--narrow">
          <DataStateNotice
            eyebrow="Album Error"
            title="Unable to load wedding story"
            message={error}
            onRetry={loadAlbum}
          />
        </div>
      </section>
    );
  }

  if (!albumBundle) {
    return (
      <>
        <PageMeta title="Album Not Found" robots="noindex, follow" />
        <section
          className="section surface-obsidian"
          style={{ paddingTop: 'calc(var(--header-height) + 5rem)' }}
        >
          <div className="container container--narrow" style={{ textAlign: 'center' }}>
            <span className="eyebrow">Weddings</span>
            <h1 className="heading-xl" style={{ marginTop: '1rem' }}>
              This wedding story could not be{' '}
              <span className="italic-accent">located.</span>
            </h1>
            <div style={{ marginTop: '2rem' }}>
              <Link to="/portfolio" className="btn btn--primary">
                Return to Weddings
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const { album, linkedFilm, prevAlbum, nextAlbum } = albumBundle;
  const hasMetadata =
    album.coupleNames || album.weddingDate || album.location;

  return (
    <>
      <PageMeta
        title={`${album.title} — Wedding Story`}
        description={
          album.description ||
          `${album.title} (${album.category}) wedding photography album by Chitrakala Production.`
        }
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Weddings', path: '/portfolio' },
          { name: album.title, path: `/portfolio/${album.slug}` },
        ]}
        ogImage={album.coverImage.fullSrc}
      />

      <section className="album-hero surface-obsidian">
        <div className="container">
          <Link to="/portfolio" className="album-back-link">
            ← All Wedding Stories
          </Link>

          <div className="page-hero__inner">
            <span className="eyebrow">
              {album.category}
              {album.isPlaceholder ? ' · Temporary Sample Album' : ''}
            </span>
            <h1 className="heading-hero">{album.title}</h1>
            {album.description && <p className="lead">{album.description}</p>}
          </div>

          <div className="album-meta-strip">
            {album.coupleNames && (
              <div className="album-meta-item">
                <span className="album-meta-item__label">Couple</span>
                <span className="album-meta-item__value">
                  {album.coupleNames}
                </span>
              </div>
            )}
            {album.weddingDate && (
              <div className="album-meta-item">
                <span className="album-meta-item__label">Date</span>
                <span className="album-meta-item__value">
                  {album.weddingDate}
                </span>
              </div>
            )}
            {album.location && (
              <div className="album-meta-item">
                <span className="album-meta-item__label">Location</span>
                <span className="album-meta-item__value">{album.location}</span>
              </div>
            )}
            <div className="album-meta-item">
              <span className="album-meta-item__label">Collection</span>
              <span className="album-meta-item__value">
                {String(album.photos.length).padStart(2, '0')} Plates
              </span>
            </div>
            {!hasMetadata && album.isPlaceholder && (
              <div className="album-meta-item">
                <span className="album-meta-item__label">Archive Status</span>
                <span className="album-meta-item__value">
                  Placeholder Preview · Ready for Client Details
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section surface-charcoal" style={{ paddingBottom: '2.5rem' }}>
        <div className="container">
          <Reveal variant="clip">
            <EditorialFrame
              src={album.coverImage.fullSrc}
              fallbackSrc={album.coverImage.fallbackSrc}
              alt={album.coverImage.alt}
              aspectRatio="16/9"
              sizes="(max-width: 640px) 94vw, 90vw"
              isPlaceholder={album.isPlaceholder}
              eager
              onSelect={
                album.photos.length > 0 ? () => setLightboxIndex(0) : undefined
              }
            />
          </Reveal>
        </div>
      </section>

      <section className="section surface-obsidian">
        <div className="container">
          {album.photos.length === 0 ? (
            <DataStateNotice
              eyebrow="Plates"
              title="No photographs published in this album yet"
              message="Photos added to this album in Supabase Storage will render here automatically."
            />
          ) : (
            <div className="album-photos-grid">
              {album.photos.map((photo, idx) => (
                <Reveal
                  key={photo.id}
                  delay={Math.min((idx % 4) * 70, 210)}
                  variant={idx % 4 === 0 || idx % 4 === 3 ? 'clip' : 'soft'}
                  className={`album-photo--${idx % 4}`}
                >
                  <EditorialFrame
                    src={photo.thumbnailSrc}
                    fallbackSrc={photo.fallbackSrc}
                    alt={photo.alt}
                    title={photo.title}
                    meta={`Plate ${String(idx + 1).padStart(2, '0')}`}
                    subcaption={photo.caption}
                    aspectRatio={photo.aspectRatio}
                    sizes={
                      idx % 4 === 0
                        ? '(max-width: 820px) 94vw, 90vw'
                        : idx % 4 === 3
                        ? '(max-width: 820px) 94vw, 76vw'
                        : '(max-width: 820px) 94vw, 46vw'
                    }
                    isPlaceholder={photo.isPlaceholder}
                    onSelect={() => setLightboxIndex(idx)}
                  />
                </Reveal>
              ))}
            </div>
          )}

          {linkedFilm && (
            <div
              style={{
                marginTop: '4.5rem',
                paddingTop: '3.5rem',
                borderTop: '1px solid var(--border-dark)',
              }}
            >
              <Reveal variant="clip">
                <span className="eyebrow" style={{ marginBottom: '1.25rem' }}>
                  Companion Wedding Film
                </span>
                <FilmPreviewFrame
                  film={linkedFilm}
                  cinemaWide
                  onOpen={setActiveFilm}
                />
              </Reveal>
            </div>
          )}

          {prevAlbum && nextAlbum && prevAlbum.id !== album.id && (
            <nav className="album-pager" aria-label="Album story navigation">
              <Link to={`/portfolio/${prevAlbum.slug}`} className="link-editorial">
                ← Previous Story: {prevAlbum.title}
              </Link>
              <Link to={`/portfolio/${nextAlbum.slug}`} className="link-editorial">
                Next Story: {nextAlbum.title} →
              </Link>
            </nav>
          )}
        </div>
      </section>

      <LightboxModal
        items={album.photos}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(-1)}
      />

      <VideoModal film={activeFilm} onClose={() => setActiveFilm(null)} />
    </>
  );
}
