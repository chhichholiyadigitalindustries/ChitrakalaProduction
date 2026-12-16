import { useCallback, useEffect, useRef, useState } from 'react';

export default function VideoModal({ film, onClose }) {
  const panelRef = useRef(null);
  const videoRef = useRef(null);
  const closeTimerRef = useRef(null);

  const [videoError, setVideoError] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const requestClose = useCallback(() => {
    if (isClosing) return;
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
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
    setVideoError(false);
    setIsBuffering(true);
    setIsPlaying(false);
    setIsClosing(false);
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [film]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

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
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!film) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else {
          requestClose();
        }
      } else if (
        event.key === ' ' &&
        document.activeElement?.tagName !== 'VIDEO' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        event.preventDefault();
        togglePlay();
      } else if (event.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [film, requestClose, togglePlay, toggleFullscreen]);

  if (!film) return null;

  return (
    <div
      className={`modal-backdrop ${isClosing ? 'modal-backdrop--closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={film.title}
      onClick={requestClose}
    >
      <div
        ref={panelRef}
        className={`modal-panel ${isFullscreen ? 'modal-panel--fullscreen' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">{film.category || film.section}</span>
            <h3 className="heading-md" style={{ marginTop: '0.4rem' }}>
              {film.title}
            </h3>
          </div>

          <div className="modal-controls">
            {film.videoUrl && !videoError && (
              <button
                type="button"
                className="modal-btn"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause film' : 'Play film'}
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
            )}
            <button
              type="button"
              className="modal-btn"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen player'}
            >
              {isFullscreen ? 'Exit Full' : 'Fullscreen'}
            </button>
            <button
              type="button"
              className="modal-btn"
              onClick={requestClose}
              aria-label="Close video player"
            >
              Close
            </button>
          </div>
        </div>

        <div className="modal-video-wrap">
          {film.videoUrl && !videoError ? (
            <>
              {isBuffering && (
                <span className="modal-loading-label">
                  Preparing screening stream…
                </span>
              )}
              <video
                ref={videoRef}
                key={film.id}
                controls
                autoPlay
                playsInline
                preload="metadata"
                poster={film.posterSrc}
                onWaiting={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onPlay={() => {
                  setIsBuffering(false);
                  setIsPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() => {
                  setIsBuffering(false);
                  setVideoError(true);
                }}
              >
                <source src={film.videoUrl} type="video/mp4" />
                Your browser does not support embedded video playback.
              </video>
            </>
          ) : (
            <div
              style={{
                padding: '2rem',
                textAlign: 'center',
                display: 'grid',
                gap: '0.75rem',
              }}
            >
              <img
                src={film.fallbackPoster || film.posterSrc}
                alt={film.posterAlt}
                style={{
                  maxHeight: '42vh',
                  marginInline: 'auto',
                  objectFit: 'contain',
                }}
              />
              <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                Video preview stream could not be loaded right now. Official
                studio films will stream from dedicated media hosting in future
                steps.
              </p>
            </div>
          )}
        </div>

        <div className="film-meta-row">
          <p className="body-copy" style={{ fontSize: '0.9rem', maxWidth: '62ch' }}>
            {film.description}
          </p>
          {film.isPlaceholder && (
            <span className="hero__placeholder-note">
              Licensed Placeholder Video · Studio Film Slot
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
