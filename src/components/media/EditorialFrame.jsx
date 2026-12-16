import { useEffect, useState } from 'react';
import { buildPexelsSrcSet, buildPexelsUrl } from '../../config/seo';

const RATIO_CLASS_MAP = {
  '4/5': 'editorial-frame--ratio-4-5',
  '3/2': 'editorial-frame--ratio-3-2',
  '16/9': 'editorial-frame--ratio-16-9',
  '21/9': 'editorial-frame--ratio-21-9',
};

const INTRINSIC_DIMENSIONS = {
  '4/5': { width: 1200, height: 1500 },
  '3/2': { width: 1200, height: 800 },
  '16/9': { width: 1600, height: 900 },
  '21/9': { width: 1680, height: 720 },
};

export default function EditorialFrame({
  src,
  fallbackSrc,
  alt,
  title,
  meta,
  subcaption,
  aspectRatio = '4/5',
  sizes = '(max-width: 768px) 100vw, 50vw',
  isPlaceholder = false,
  eager = false,
  onSelect,
  className = '',
}) {
  const [loaded, setLoaded] = useState(false);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    setUseFallback(false);
    setLoaded(false);
  }, [src]);

  const ratioClass = RATIO_CLASS_MAP[aspectRatio] || 'editorial-frame--ratio-4-5';
  const dims = INTRINSIC_DIMENSIONS[aspectRatio] || INTRINSIC_DIMENSIONS['4/5'];
  const activeSrc = useFallback && fallbackSrc ? fallbackSrc : src;
  const webpSrcSet =
    !useFallback ? buildPexelsSrcSet(src, [600, 1000, 1400], 'webp') : undefined;
  const jpgSrc = !useFallback ? buildPexelsUrl(src, 1200) : activeSrc;

  const frameBody = (
    <div
      className={`editorial-frame ${ratioClass} ${
        onSelect ? 'editorial-frame--interactive' : ''
      } ${!loaded ? 'editorial-skeleton' : ''}`}
      data-cursor={onSelect ? 'View' : undefined}
    >
      {isPlaceholder && (
        <span className="editorial-frame__badge">Temporary Placeholder</span>
      )}
      <picture>
        {webpSrcSet && (
          <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
        )}
        <img
          src={jpgSrc}
          alt={alt}
          width={dims.width}
          height={dims.height}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={eager ? 'high' : undefined}
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (fallbackSrc && !useFallback) {
              setUseFallback(true);
            } else {
              setLoaded(true);
            }
          }}
          className={`editorial-frame__img ${loaded ? 'is-loaded' : ''}`}
        />
      </picture>
      {onSelect && (
        <div className="editorial-frame__hover" aria-hidden="true">
          <span className="editorial-frame__hover-cta">Open Plate</span>
          <span className="editorial-frame__hover-cta editorial-frame__hover-arrow">
            ↗
          </span>
        </div>
      )}
    </div>
  );

  return (
    <figure style={{ margin: 0 }} className={className}>
      {onSelect ? (
        <button
          type="button"
          onClick={onSelect}
          aria-label={`Inspect ${title || alt}`}
          style={{
            display: 'block',
            width: '100%',
            padding: 0,
            border: 0,
            background: 'none',
            textAlign: 'left',
          }}
        >
          {frameBody}
        </button>
      ) : (
        frameBody
      )}
      {(title || meta || subcaption) && (
        <figcaption>
          {(title || meta) && (
            <div className="editorial-frame__caption">
              {title && <h3 className="editorial-frame__title">{title}</h3>}
              {meta && <span className="editorial-frame__meta">{meta}</span>}
            </div>
          )}
          {subcaption && (
            <p className="editorial-frame__subcaption">{subcaption}</p>
          )}
        </figcaption>
      )}
    </figure>
  );
}
