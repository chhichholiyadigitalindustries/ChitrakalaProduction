import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { WEDDING_CATEGORIES } from '../data/placeholderMedia';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import { getCachedQuery } from '../lib/queryCache';
import {
  fetchPublicAlbumCategories,
  fetchPublishedAlbums,
} from '../services/albumService';
import EditorialFrame from '../components/media/EditorialFrame';
import DataStateNotice from '../components/ui/DataStateNotice';
import LightboxModal from '../components/ui/LightboxModal';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';

const ASYMMETRIC_SLOTS = [
  'album-card--lead',
  'album-card--tall',
  'album-card--wide',
  'album-card--portrait',
  'album-card--pair-left',
  'album-card--pair-right',
];

export default function PortfolioPage() {
  const { cms } = useSiteContent();
  const hero = cms?.portfolioHero || {};
  const [categories, setCategories] = useState(WEDDING_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All Stories');
  const [albums, setAlbums] = useState([]);
  const [source, setSource] = useState('placeholder-preview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightboxItems, setLightboxItems] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  useEffect(() => {
    let active = true;
    fetchPublicAlbumCategories().then((cats) => {
      if (active && Array.isArray(cats) && cats.length > 0) {
        setCategories(cats);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const loadAlbums = useCallback(() => {
    let mounted = true;
    const warmAll = getCachedQuery('albums:published:all');
    if (warmAll && !warmAll.error) {
      const next =
        selectedCategory === 'All Stories'
          ? warmAll.data
          : warmAll.data.filter((a) => a.category === selectedCategory);
      setAlbums(next);
      setSource(warmAll.source);
      setError(null);
      setLoading(false);
      setLightboxIndex(-1);
      return undefined;
    }

    setLoading(true);
    setError(null);
    setLightboxIndex(-1);

    fetchPublishedAlbums({ category: selectedCategory })
      .then((res) => {
        if (!mounted) return;
        setAlbums(res.data || []);
        setSource(res.source);
        setError(res.error || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setAlbums([]);
        setError(err?.message || 'Unable to load wedding albums.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedCategory]);

  useEffect(() => {
    return loadAlbums();
  }, [loadAlbums]);

  const openAlbumCoverLightbox = (album) => {
    if (!album.photos || album.photos.length === 0) return;
    setLightboxItems(album.photos);
    setLightboxIndex(0);
  };

  return (
    <>
      <PageMeta
        pageKey="portfolio"
        title="Weddings & Bridal Photography Portfolio"
        description="Explore wedding photography, pre-wedding photography, engagement, bridal photography, groom portraits, and family galleries by Chitrakala Production in Charkhi Dadri, Haryana."
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">{hero.eyebrow || 'Chapter II · Weddings'}</span>
            <h1 className="heading-hero">
              {hero.title || 'Editorial'}{' '}
              {hero.italicWord && (
                <span className="italic-accent">{hero.italicWord}</span>
              )}
            </h1>
            <p className="lead">{hero.description}</p>
          </div>
        </div>
      </section>

      <section className="section surface-obsidian">
        <div className="container">
          <div
            className="filter-bar"
            role="tablist"
            aria-label="Filter wedding stories by category"
          >
            {categories.map((category) => {
              const active = category === selectedCategory;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`filter-tab ${active ? 'filter-tab--active' : ''}`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="albums-editorial-grid" aria-busy="true">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className={`editorial-skeleton ${
                    ASYMMETRIC_SLOTS[slot % ASYMMETRIC_SLOTS.length]
                  } ${
                    slot % 2 === 0
                      ? 'editorial-frame--ratio-3-2'
                      : 'editorial-frame--ratio-4-5'
                  }`}
                />
              ))}
            </div>
          ) : error ? (
            <DataStateNotice
              eyebrow="Gallery Error"
              title="Could not load published wedding albums"
              message={error}
              onRetry={loadAlbums}
            />
          ) : albums.length === 0 ? (
            <DataStateNotice
              eyebrow="Published Archive"
              title={`No published albums in "${selectedCategory}" yet`}
              message="Published wedding albums added from the Studio Admin Portal appear here automatically."
            />
          ) : (
            <div key={selectedCategory} className="albums-editorial-grid">
              {albums.map((album, idx) => {
                const slotClass =
                  albums.length === 1
                    ? 'album-card--lead'
                    : ASYMMETRIC_SLOTS[idx % ASYMMETRIC_SLOTS.length];

                return (
                  <Reveal
                    key={album.id}
                    delay={Math.min(idx * 65, 260)}
                    variant={idx % 2 === 0 ? 'clip' : 'soft'}
                    className={slotClass}
                  >
                    <article className="album-card">
                      <Link
                        to={`/portfolio/${album.slug}`}
                        className="album-card__link"
                        data-cursor="Story"
                      >
                        <EditorialFrame
                          src={album.coverImage.thumbnailSrc}
                          fallbackSrc={album.coverImage.fallbackSrc}
                          alt={album.coverImage.alt}
                          aspectRatio={album.coverImage.aspectRatio}
                          eager={idx < 2}
                          priority={idx === 0}
                          sizes={
                            slotClass === 'album-card--lead'
                              ? '(max-width: 820px) 94vw, 62vw'
                              : '(max-width: 820px) 94vw, 44vw'
                          }
                          isPlaceholder={album.isPlaceholder}
                        />
                        <div className="album-card__meta-row">
                          <span className="eyebrow">{album.category}</span>
                          <span className="album-card__count">
                            {String(album.photos.length).padStart(2, '0')} Plates
                          </span>
                        </div>
                        <h2 className="album-card__title">{album.title}</h2>
                        {album.description && (
                          <p className="album-card__desc">{album.description}</p>
                        )}
                      </Link>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '1.5rem',
                          marginTop: '0.25rem',
                        }}
                      >
                        <Link
                          to={`/portfolio/${album.slug}`}
                          className="link-editorial"
                        >
                          Open Story →
                        </Link>
                        {album.photos.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openAlbumCoverLightbox(album)}
                            className="link-editorial"
                            style={{
                              background: 'none',
                              borderTop: 0,
                              borderLeft: 0,
                              borderRight: 0,
                              paddingInline: 0,
                              cursor: 'pointer',
                              color: 'var(--text-muted)',
                            }}
                          >
                            Inspect Plates
                          </button>
                        )}
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}

          {source === 'placeholder-preview' && albums.some((a) => a.isPlaceholder) && (
            <div className="archive-notice">
              <span className="eyebrow">Temporary Placeholder Albums</span>
              <h2 className="archive-notice__title">
                Structured for Supabase Dynamic Galleries
              </h2>
              <p className="body-copy">
                These albums display temporary Indian wedding placeholder imagery
                while Supabase environment credentials are awaiting setup. Once
                connected, published albums stream directly from PostgreSQL and
                Supabase Storage.
              </p>
              <div style={{ marginTop: '0.5rem' }}>
                <Link to="/contact" className="link-editorial">
                  Request a Private Studio Viewing →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <LightboxModal
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(-1)}
      />
    </>
  );
}
