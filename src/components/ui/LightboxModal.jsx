import { useCallback, useEffect, useRef, useState } from 'react';
import { buildStudioMediaSources } from '../../config/seo';

export default function LightboxModal({
  items = [],
  activeIndex = -1,
  onChangeIndex,
  onClose,
}) {
  const isOpen = activeIndex >= 0 && activeIndex < items.length;
  const item = isOpen ? items[activeIndex] : null;
  const panelRef = useRef(null);
  const touchStartX = useRef(null);
  const touchDeltaX = useRef(0);
  const closeTimerRef = useRef(null);

  const [imgSrc, setImgSrc] = useState('');
  const [imgLoaded, setImgLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const requestClose = useCallback(() => {
    if (isClosing) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      onClose();
      return;
    }
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 210);
  }, [isClosing, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setIsClosing(false);
    }
    const studioSources =
    imgSrc && imgSrc !== item.fallbackSrc
      ? buildStudioMediaSources(imgSrc)
      : null;

  return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (item) {
      setImgLoaded(false);
      setImgSrc(item.fullSrc || item.src || item.thumbnailSrc);
    }
  }, [item]);

  const goPrev = useCallback(() => {
    if (items.length <= 1) return;
    onChangeIndex((activeIndex - 1 + items.length) % items.length);
  }, [activeIndex, items.length, onChangeIndex]);

  const goNext = useCallback(() => {
    if (items.length <= 1) return;
    onChangeIndex((activeIndex + 1) % items.length);
  }, [activeIndex, items.length, onChangeIndex]);

  const toggleFullscreen = useCallback(async () => {
    const target = panelRef.current;
    if (!target) return;
    try {
      if (!document.fullscreenElement) {
        if (target.requestFullscreen) {
          await target.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted environments
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    const studioSources =
    imgSrc && imgSrc !== item.fallbackSrc
      ? buildStudioMediaSources(imgSrc)
      : null;

  return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else {
          requestClose();
        }
      } else if (event.key === 'ArrowLeft') {
        goPrev();
      } else if (event.key === 'ArrowRight') {
        goNext();
      } else if (event.key === 'Home' && items.length > 1) {
        onChangeIndex(0);
      } else if (event.key === 'End' && items.length > 1) {
        onChangeIndex(items.length - 1);
      } else if (event.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    const studioSources =
    imgSrc && imgSrc !== item.fallbackSrc
      ? buildStudioMediaSources(imgSrc)
      : null;

  return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    isOpen,
    goPrev,
    goNext,
    items.length,
    onChangeIndex,
    requestClose,
    toggleFullscreen,
  ]);

  if (!item) return null;

  const hasMultiple = items.length > 1;

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e) => {
    if (touchStartX.current === null || e.touches.length !== 1) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const delta = touchDeltaX.current;
    touchStartX.current = null;
    touchDeltaX.current = 0;
    if (Math.abs(delta) > 48) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const studioSources =
    imgSrc && imgSrc !== item.fallbackSrc
      ? buildStudioMediaSources(imgSrc)
      : null;

  return (
    <div
      className={`modal-backdrop ${isClosing ? 'modal-backdrop--closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={requestClose}
    >
      <div
        ref={panelRef}
        className={`modal-panel ${isFullscreen ? 'modal-panel--fullscreen' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {item.category || 'Plate'}
              {hasMultiple &&
                ` · ${String(activeIndex + 1).padStart(2, '0')} / ${String(
                  items.length
                ).padStart(2, '0')}`}
            </span>
            <h3 className="heading-md" style={{ marginTop: '0.4rem' }}>
              {item.title}
            </h3>
          </div>

          <div className="modal-controls">
            {hasMultiple && (
              <>
                <button
                  type="button"
                  className="modal-btn"
                  onClick={goPrev}
                  aria-label="Previous image"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="modal-btn"
                  onClick={goNext}
                  aria-label="Next image"
                >
                  Next →
                </button>
              </>
            )}
            <button
              type="button"
              className="modal-btn"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
            >
              {isFullscreen ? 'Exit Full' : 'Fullscreen'}
            </button>
            <button
              type="button"
              className="modal-btn"
              onClick={requestClose}
              aria-label="Close lightbox"
            >
              Close
            </button>
          </div>
        </div>

        <div
          className="modal-media"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {!imgLoaded && (
            <span className="modal-loading-label">Loading full plate…</span>
          )}
          <picture key={item.id || imgSrc}>
            {studioSources?.fullAvif && (
              <source type="image/avif" srcSet={studioSources.fullAvif} />
            )}
            <img
              src={imgSrc}
              alt={item.alt}
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              onError={() => {
                if (item.fallbackSrc && imgSrc !== item.fallbackSrc) {
                  setImgSrc(item.fallbackSrc);
                } else {
                  setImgLoaded(true);
                }
              }}
              className={`modal-media__img ${imgLoaded ? 'is-loaded' : ''}`}
            />
          </picture>
        </div>

        <div className="film-meta-row">
          <p className="body-copy" style={{ fontSize: '0.9rem' }}>
            {item.caption}
          </p>
          <span className="hero__placeholder-note">
            {item.isPlaceholder
              ? 'Temporary Visual Placeholder · Swipe or Use Arrow Keys'
              : 'Swipe or Use Arrow Keys'}
          </span>
        </div>
      </div>
    </div>
  );
}
