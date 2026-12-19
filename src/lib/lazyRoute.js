import { lazy } from 'react';

const prefetcherRegistry = new Map();

function isChunkLoadError(err) {
  if (!err) return false;
  const msg = String(err?.message || err);
  return (
    err?.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk .* failed|dynamically imported module/i.test(
      msg
    )
  );
}

/**
 * Wraps dynamic route imports with automatic retry on transient network
 * interruptions and exposes a .preload(routePath) registry for navigation links.
 */
export function lazyWithRetry(importer, routePaths = []) {
  let cachedPromise = null;

  const load = async () => {
    if (!cachedPromise) {
      cachedPromise = (async () => {
        const delays = [150, 350];
        let lastError = null;

        for (let attempt = 0; attempt <= delays.length; attempt += 1) {
          try {
            return await importer();
          } catch (err) {
            lastError = err;
            if (!isChunkLoadError(err) || attempt === delays.length) {
              break;
            }
            await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
          }
        }

        // Clear cached rejection so manual retry or subsequent route navigation can try again.
        cachedPromise = null;
        throw lastError;
      })();
    }
    return cachedPromise;
  };

  const Component = lazy(load);
  Component.preload = load;

  const paths = Array.isArray(routePaths) ? routePaths : [routePaths];
  paths.forEach((p) => {
    if (p) prefetcherRegistry.set(p, load);
  });

  return Component;
}

export function prefetchRoute(pathname) {
  if (!pathname) return;
  const loader = prefetcherRegistry.get(pathname);
  if (loader) {
    loader().catch(() => {
      // Prefetch errors are non-fatal; retry logic runs on active navigation.
    });
  }
}

export function prefetchPublicRoutesIdle() {
  if (typeof window === 'undefined') return undefined;
  const conn = navigator?.connection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
    return undefined;
  }

  const runPrefetch = () => {
    ['/about', '/director', '/portfolio', '/films', '/blog', '/contact'].forEach((path) => {
      prefetchRoute(path);
    });
  };

  if (typeof window.requestIdleCallback === 'function') {
    const idleId = window.requestIdleCallback(runPrefetch, { timeout: 2200 });
    return () => window.cancelIdleCallback(idleId);
  }

  const timerId = window.setTimeout(runPrefetch, 1200);
  return () => window.clearTimeout(timerId);
}
