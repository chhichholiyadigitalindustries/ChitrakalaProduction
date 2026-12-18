import { Component } from 'react';
import { Link } from 'react-router-dom';

function isChunkFailure(error) {
  const msg = String(error?.message || error || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(
    msg
  );
}

/**
 * Resets automatically when `resetKey` (e.g. location.pathname) changes so
 * fast route switches recover immediately without a full page refresh.
 */
export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleRetry() {
    if (isChunkFailure(this.state.error) && typeof window !== 'undefined') {
      const retryKey = 'cp_chunk_reload';
      const last = Number(sessionStorage.getItem(retryKey) || 0);
      if (Date.now() - last > 10_000) {
        sessionStorage.setItem(retryKey, String(Date.now()));
        window.location.reload();
        return;
      }
    }
    this.setState({ hasError: false, error: null });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const chunkError = isChunkFailure(this.state.error);

    return (
      <section
        className="section surface-obsidian"
        style={{
          minHeight: '62vh',
          display: 'grid',
          placeItems: 'center',
          paddingTop: 'calc(var(--header-height) + 2rem)',
        }}
        role="alert"
      >
        <div
          className="container"
          style={{
            maxWidth: '34rem',
            textAlign: 'center',
            display: 'grid',
            gap: '1.15rem',
            justifyItems: 'center',
          }}
        >
          <span className="eyebrow">Chitrakala Production</span>
          <h1 className="heading-lg" style={{ color: 'var(--text-ivory)' }}>
            {chunkError
              ? 'This page took a moment to reconnect.'
              : 'Something interrupted this view.'}
          </h1>
          <p className="lead" style={{ color: 'var(--text-muted)' }}>
            {chunkError
              ? 'A fresh version of the studio gallery may have just been published. Tap below to reload cleanly.'
              : 'No work was lost. You can retry loading this page or continue to another chapter.'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={this.handleRetry}
            >
              Try Again
            </button>
            <Link to="/" className="btn-ghost">
              Return Home
            </Link>
          </div>
        </div>
      </section>
    );
  }
}
