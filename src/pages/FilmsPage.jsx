import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FILM_CATEGORIES } from '../data/placeholderMedia';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import { getCachedQuery } from '../lib/queryCache';
import { fetchPublishedFilms } from '../services/filmService';
import FilmPreviewFrame from '../components/media/FilmPreviewFrame';
import DataStateNotice from '../components/ui/DataStateNotice';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import SectionHeader from '../components/ui/SectionHeader';
import VideoModal from '../components/ui/VideoModal';

const DISPLAY_GROUPS = [
  'Cinematic Stories',
  'Wedding Highlights',
  'Pre-Wedding Films',
  'Wedding Teasers',
];

export default function FilmsPage() {
  const { cms } = useSiteContent();
  const hero = cms?.filmsHero || {};
  const [selectedCategory, setSelectedCategory] = useState('All Films');
  const [films, setFilms] = useState([]);
  const [source, setSource] = useState('placeholder-preview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilm, setActiveFilm] = useState(null);

  const loadFilms = useCallback(() => {
    let mounted = true;
    const warmAll = getCachedQuery('films:published:all');
    if (warmAll && !warmAll.error) {
      const next =
        selectedCategory === 'All Films'
          ? warmAll.data
          : warmAll.data.filter((f) => f.category === selectedCategory);
      setFilms(next);
      setSource(warmAll.source);
      setError(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    fetchPublishedFilms({ category: selectedCategory })
      .then((res) => {
        if (!mounted) return;
        setFilms(res.data || []);
        setSource(res.source);
        setError(res.error || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setFilms([]);
        setError(err?.message || 'Unable to load wedding films.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedCategory]);

  useEffect(() => {
    return loadFilms();
  }, [loadFilms]);

  const groupsToRender =
    selectedCategory === 'All Films' ? DISPLAY_GROUPS : [selectedCategory];

  return (
    <>
      <PageMeta
        pageKey="films"
        title="Cinematic Wedding Films & Videography"
        description="Watch cinematic wedding films, wedding highlights, pre-wedding films, and wedding videography previews by Chitrakala Production in Charkhi Dadri, Haryana."
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">{hero.eyebrow || 'Chapter III · Films'}</span>
            <h1 className="heading-hero">
              {hero.title || 'Stories told in'}{' '}
              {hero.italicWord && (
                <span className="italic-accent">{hero.italicWord}</span>
              )}
            </h1>
            <p className="lead">{hero.description}</p>
          </div>
        </div>
      </section>

      <section className="section surface-charcoal">
        <div className="container">
          <div
            className="filter-bar"
            role="tablist"
            aria-label="Filter wedding films by category"
          >
            {FILM_CATEGORIES.map((category) => {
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
            <div className="films-grid films-grid--two" aria-busy="true">
              {[0, 1].map((slot) => (
                <div
                  key={slot}
                  className="editorial-skeleton editorial-frame--ratio-16-9"
                />
              ))}
            </div>
          ) : error ? (
            <DataStateNotice
              eyebrow="Cinema Error"
              title="Could not load published films"
              message={error}
              onRetry={loadFilms}
            />
          ) : films.length === 0 ? (
            <DataStateNotice
              eyebrow="Cinema Archive"
              title={`No published films in "${selectedCategory}" yet`}
              message="Published wedding films uploaded to Supabase Storage will appear here automatically."
            />
          ) : (
            <div
              key={selectedCategory}
              className="albums-editorial-grid"
              style={{ display: 'block' }}
            >
              {groupsToRender.map((groupName, groupIdx) => {
                const groupFilms = films.filter(
                  (film) => film.category === groupName
                );
                if (groupFilms.length === 0) return null;

                const isCinemaLead =
                  groupName === 'Cinematic Stories' && groupFilms.length === 1;

                return (
                  <div key={groupName} className="film-section-block">
                    <Reveal>
                      <SectionHeader
                        eyebrow={`Reel ${String(groupIdx + 1).padStart(2, '0')}`}
                        title={groupName}
                      />
                    </Reveal>

                    <div
                      className={`films-grid ${
                        isCinemaLead ? '' : 'films-grid--two'
                      }`}
                    >
                      {groupFilms.map((film, idx) => (
                        <Reveal
                          key={film.id}
                          delay={idx * 85}
                          variant={isCinemaLead ? 'clip' : 'soft'}
                        >
                          <FilmPreviewFrame
                            film={film}
                            featured={isCinemaLead}
                            cinemaWide={isCinemaLead}
                            eager={groupIdx === 0 && idx < 2}
                            onOpen={setActiveFilm}
                          />
                        </Reveal>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {source === 'placeholder-preview' && (
            <div className="archive-notice">
              <span className="eyebrow">Screening Note</span>
              <h2 className="archive-notice__title">
                Placeholder Cinema Streams
              </h2>
              <p className="body-copy">
                These screening frames use licensed temporary stock video until
                Supabase credentials and official Chitrakala Production wedding
                films are connected.
              </p>
              <div style={{ marginTop: '0.5rem' }}>
                <Link to="/contact" className="link-editorial">
                  Enquire About Film Coverage →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <VideoModal film={activeFilm} onClose={() => setActiveFilm(null)} />
    </>
  );
}
