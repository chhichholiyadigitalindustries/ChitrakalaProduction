import { useEffect, useRef, useState } from 'react';
import { buildResponsiveImageSources } from '../../config/seo';

const RATIO_CLASS_MAP = {
  '2/3': 'editorial-frame--ratio-2-3',
  '3/4': 'editorial-frame--ratio-3-4',
  '4/5': 'editorial-frame--ratio-4-5',
  '3/2': 'editorial-frame--ratio-3-2',
  '16/9': 'editorial-frame--ratio-16-9',
  '21/9': 'editorial-frame--ratio-21-9',
};

const INTRINSIC_DIMENSIONS = {
  '2/3': { width: 920, height: 1380 },
  '3/4': { width: 920, height: 1227 },
  '4/5': { width: 920, height: 1150 },
  '3/2': { width: 920, height: 613 },
  '16/9': { width: 1200, height: 675 },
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
  sizes = '(max-width: 640px) 92vw, (max-width: 1024px) 48vw, 44vw',
  isPlaceholder = false,
  eager = false,
  priority = false,
  contain = false,
  hoverLabel = 'Open Plate',
  onSelect,
  className = '',
}) {
  const imgRef = useRef(null);
  const showImmediately = Boolean(eager || priority);
  const [loaded, setLoaded] = useState(showImmediately);
  const [useFallback, setUseFallback] = useState(false);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setUseFallback(false);
    setBroken(false);
    if (showImmediately) {
      setLoaded(true);
      return;
    }
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src, showImmediately]);

  const ratioClass = RATIO_CLASS_MAP[aspectRatio] || 'editorial-frame--ratio-4-5';
  const dims = INTRINSIC_DIMENSIONS[aspectRatio] || INTRINSIC_DIMENSIONS['4/5'];
  const activeSrc = useFallback && fallbackSrc ? fallbackSrc : src;
  const responsive = !useFallback
    ? buildResponsiveImageSources(src, { widths: [520, 920, 1400] })
    : null;
  const imgSrc = useFallback ? activeSrc : responsive?.fallbackSrc || activeSrc;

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
        {responsive?.avifSrcSet && (
          <source
            type="image/avif"
            srcSet={responsive.avifSrcSet}
            sizes={sizes}
          />
        )}
        {responsive?.webpSrcSet && (
          <source
            type="image/webp"
            srcSet={responsive.webpSrcSet}
            sizes={sizes}
          />
        )}
        <img
          ref={imgRef}
          src={imgSrc}
          alt={alt}
          width={dims.width}
          height={dims.height}
          loading={showImmediately ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : undefined}
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (fallbackSrc && !useFallback) {
              setUseFallback(true);
            } else {
              setBroken(true);
              setLoaded(true);
            }
          }}
          className={`editorial-frame__img ${contain ? 'editorial-frame__img--contain ' : ''}${showImmediately ? 'editorial-frame__img--eager ' : ''}${loaded ? 'is-loaded' : ''}`}
          style={broken ? { opacity: 0 } : undefined}
        />
      </picture>
      {onSelect && (
        <div className="editorial-frame__hover" aria-hidden="true">
          <span className="editorial-frame__hover-cta">{hoverLabel}</span>
          <span className="editorial-frame__hover-cta editorial-frame__hover-arrow">
            ↗
          </span>
        </div>
      )}
    </div>
  );

  return (
    <figure style={{ margin: 0, width: '100%', minWidth: 0 }} className={className}>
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
