import { useEffect, useState } from 'react';
import { buildPexelsSrcSet, buildPexelsUrl } from '../../config/seo';

export default function FilmPreviewFrame({
  film,
  featured = false,
  cinemaWide = false,
  onOpen,
}) {
  const initialPoster = film.thumbnailSrc || film.posterSrc;
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    setUseFallback(false);
  }, [film]);

  const webpSrcSet = !useFallback
    ? buildPexelsSrcSet(initialPoster, [640, 1000, 1400], 'webp')
    : undefined;
  const jpgSrc =
    useFallback && film.fallbackPoster
      ? film.fallbackPoster
      : buildPexelsUrl(initialPoster, 1200);

  return (
    <article className="film-card">
      <button
        type="button"
        className={`film-preview-trigger ${
          cinemaWide ? 'film-preview-trigger--cinema' : ''
        }`}
        data-cursor="Play"
        onClick={() => onOpen(film)}
        aria-label={`Play ${film.title}`}
      >
        <picture>
          {webpSrcSet && (
            <source
              type="image/webp"
              srcSet={webpSrcSet}
              sizes="(max-width: 768px) 100vw, 80vw"
            />
          )}
          <img
            src={jpgSrc}
            alt={film.posterAlt}
            width={1200}
            height={675}
            loading={featured ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => {
              if (film.fallbackPoster && !useFallback) {
                setUseFallback(true);
              }
            }}
          />
        </picture>
        <div className="film-preview__overlay">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            {film.isPlaceholder && (
              <span
                className="editorial-frame__badge"
                style={{ position: 'static' }}
              >
                Placeholder Video
              </span>
            )}
            <span
              style={{
                fontSize: '0.66rem',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: 'var(--text-ivory)',
                opacity: 0.88,
                marginLeft: 'auto',
              }}
            >
              {film.duration || film.format}
            </span>
          </div>

          <div className="film-play-cue" aria-hidden="true">
            <svg width="16" height="18" viewBox="0 0 18 20" fill="none">
              <path
                d="M2 1.5L16.5 10L2 18.5V1.5Z"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>
          </div>

          <span
            style={{
              fontSize: '0.66rem',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: 'var(--accent-champagne)',
            }}
          >
            Watch Screening
          </span>
        </div>
      </button>

      <div className="film-meta-row">
        <div>
          <span
            style={{
              display: 'block',
              fontSize: '0.68rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: 'var(--accent-champagne)',
              marginBottom: '0.35rem',
            }}
          >
            {film.category || film.section}
          </span>
          <h3 className="heading-md">{film.title}</h3>
        </div>
      </div>

      <p className="body-copy">{film.description}</p>
    </article>
  );
}
