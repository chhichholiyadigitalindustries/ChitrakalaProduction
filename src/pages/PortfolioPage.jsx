import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ALL_CATEGORIES_LABEL,
  PHOTOGRAPHY_CATEGORIES,
} from '../config/photographyCategories.js';
import { SERVICE_BY_PORTFOLIO_CATEGORY } from '../config/seoContent.js';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import { getCachedQuery } from '../lib/queryCache.js';
import {
  fetchPublicAlbumCategories,
  fetchPublishedAlbums,
} from '../services/albumService.js';
import { fetchPublishedGalleryPhotos } from '../services/galleryService.js';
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

const DEFAULT_CATEGORY_TABS = [ALL_CATEGORIES_LABEL, ...PHOTOGRAPHY_CATEGORIES];

export default function PortfolioPage() {
  const { cms } = useSiteContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const hero = cms?.portfolioHero || {};

  const initialCatParam = searchParams.get('category');
  const initialSelected =
    initialCatParam && DEFAULT_CATEGORY_TABS.includes(initialCatParam)
      ? initialCatParam
      : ALL_CATEGORIES_LABEL;

  const [categories, setCategories] = useState(DEFAULT_CATEGORY_TABS);
  const [selectedCategory, setSelectedCategory] = useState(initialSelected);
  const [photos, setPhotos] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [lightboxItems, setLightboxItems] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && categories.includes(paramCat) && paramCat !== selectedCategory) {
      setSelectedCategory(paramCat);
    } else if (!paramCat && selectedCategory !== ALL_CATEGORIES_LABEL) {
      // keep manual state unless URL explicitly selects a category
    }
  }, [searchParams, categories, selectedCategory]);

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    if (cat === ALL_CATEGORIES_LABEL) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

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

  const loadPortfolio = useCallback(() => {
    let mounted = true;
    const warmPhotos = getCachedQuery('gallery:published:all');
    const warmAlbums = getCachedQuery('albums:published:db');

    if (warmPhotos && !warmPhotos.error && warmAlbums && !warmAlbums.error) {
      const nextPhotos =
        selectedCategory === ALL_CATEGORIES_LABEL
          ? warmPhotos.data
          : warmPhotos.data.filter((p) => p.category === selectedCategory);
      const nextAlbums =
        selectedCategory === ALL_CATEGORIES_LABEL
          ? warmAlbums.data
          : warmAlbums.data.filter((a) => a.category === selectedCategory);

      setPhotos(nextPhotos);
      setAlbums(nextAlbums);
      setError(null);
      setLoading(false);
      setLightboxIndex(-1);
      return undefined;
    }

    setLoading(true);
    setError(null);
    setLightboxIndex(-1);

    Promise.all([
      fetchPublishedGalleryPhotos({ category: selectedCategory }),
      fetchPublishedAlbums({
        category: selectedCategory,
        includeShowcase: false,
      }),
    ])
      .then(([photosRes, albumsRes]) => {
        if (!mounted) return;
        setPhotos(photosRes.data || []);
        setAlbums(albumsRes.data || []);
        setError(photosRes.error || albumsRes.error || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setPhotos([]);
        setAlbums([]);
        setError(err?.message || 'Unable to load photography gallery.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedCategory]);

  useEffect(() => {
    return loadPortfolio();
  }, [loadPortfolio]);

  const openPhotoLightbox = (idx) => {
    if (!photos.length) return;
    setLightboxItems(photos);
    setLightboxIndex(idx);
  };

  const openAlbumCoverLightbox = (album) => {
    if (!album.photos || album.photos.length === 0) return;
    setLightboxItems(album.photos);
    setLightboxIndex(0);
  };

  const isEmpty = !loading && !error && photos.length === 0 && albums.length === 0;

  return (
    <>
      <PageMeta
        pageKey="portfolio"
        title="Photography Gallery & Portfolio"
        description="Explore wedding photography, pre-wedding, ring ceremony, fashion shoot, event, portrait, product, maternity, baby, birthday, and food photography by Chitrakala Production."
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">
              {hero.eyebrow || 'Chapter II · Photography'}
            </span>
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
            aria-label="Filter photography gallery by category"
          >
            {categories.map((category) => {
              const active = category === selectedCategory;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectCategory(category)}
                  className={`filter-tab ${active ? 'filter-tab--active' : ''}`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {selectedCategory !== ALL_CATEGORIES_LABEL &&
            SERVICE_BY_PORTFOLIO_CATEGORY[selectedCategory] && (
              <div className="seo-portfolio-hint">
                <span>
                  Reading about planning &amp; packages for{' '}
                  <strong>{selectedCategory}</strong>?
                </span>
                <Link
                  to={`/services/${SERVICE_BY_PORTFOLIO_CATEGORY[selectedCategory].slug}`}
                  className="link-editorial"
                >
                  Open {selectedCategory} Service Guide →
                </Link>
              </div>
            )}

          {loading ? (
            <div className="portfolio-masonry" aria-busy="true">
              {[0, 1, 2, 3, 4, 5].map((slot) => (
                <div
                  key={slot}
                  className={`portfolio-masonry__item editorial-skeleton ${
                    slot % 2 === 0
                      ? 'editorial-frame--ratio-4-5'
                      : 'editorial-frame--ratio-3-2'
                  }`}
                />
              ))}
            </div>
          ) : error ? (
            <DataStateNotice
              eyebrow="Gallery Error"
              title="Could not load photography gallery"
              message={error}
              onRetry={loadPortfolio}
            />
          ) : isEmpty ? (
            <DataStateNotice
              eyebrow={
                selectedCategory === ALL_CATEGORIES_LABEL
                  ? 'Studio Archive'
                  : selectedCategory
              }
              title={
                selectedCategory === ALL_CATEGORIES_LABEL
                  ? 'No photographs published yet'
                  : `No photographs published in "${selectedCategory}" yet`
              }
              message="Photographs uploaded for this category from the Studio Admin Panel will appear here automatically."
            />
          ) : (
            <div key={selectedCategory} style={{ display: 'grid', gap: '4rem' }}>
              {photos.length > 0 && (
                <div className="portfolio-masonry">
                  {photos.map((photo, idx) => (
                    <Reveal
                      key={photo.id}
                      delay={Math.min((idx % 6) * 55, 220)}
                      variant={idx % 2 === 0 ? 'clip' : 'soft'}
                      className="portfolio-masonry__item"
                    >
                      <EditorialFrame
                        src={photo.thumbnailSrc}
                        alt={photo.alt}
                        title={photo.title}
                        meta={photo.category}
                        subcaption={photo.caption}
                        aspectRatio={photo.aspectRatio}
                        eager={idx < 3}
                        priority={idx === 0}
                        sizes="(max-width: 679px) 94vw, (max-width: 1079px) 46vw, 31vw"
                        onSelect={() => openPhotoLightbox(idx)}
                      />
                    </Reveal>
                  ))}
                </div>
              )}

              {albums.length > 0 && (
                <div
                  className={
                    photos.length > 0 ? 'portfolio-albums-subsection' : undefined
                  }
                >
                  {photos.length > 0 && (
                    <div style={{ marginBottom: '2.25rem' }}>
                      <span className="eyebrow">Curated Monographs</span>
                      <h2 className="heading-lg" style={{ marginTop: '0.45rem' }}>
                        Story <span className="italic-accent">Albums</span>
                      </h2>
                    </div>
                  )}

                  <div className="albums-editorial-grid">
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
                                alt={album.coverImage.alt}
                                aspectRatio={album.coverImage.aspectRatio}
                                eager={idx < 2 && photos.length === 0}
                                sizes={
                                  slotClass === 'album-card--lead'
                                    ? '(max-width: 820px) 94vw, 62vw'
                                    : '(max-width: 820px) 94vw, 44vw'
                                }
                              />
                              <div className="album-card__meta-row">
                                <span className="eyebrow">{album.category}</span>
                                <span className="album-card__count">
                                  {String(album.photos.length).padStart(2, '0')} Plates
                                </span>
                              </div>
                              <h2 className="album-card__title">{album.title}</h2>
                              {album.description && (
                                <p className="album-card__desc">
                                  {album.description}
                                </p>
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
                </div>
              )}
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
