const DEFAULT_TTL_MS = 90_000;
const valueCache = new Map();
const inflightCache = new Map();

/**
 * Returns cached value synchronously when fresh, or null if absent/expired.
 */
export function getCachedQuery(key) {
  const entry = valueCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    valueCache.delete(key);
    return null;
  }
  return entry.value;
}

/**
 * Deduplicates concurrent requests for the same key and caches successful results
 * in memory across route changes.
 */
export async function cachedQuery(key, fetcher, { ttlMs = DEFAULT_TTL_MS } = {}) {
  const fresh = getCachedQuery(key);
  if (fresh !== null) return fresh;

  if (inflightCache.has(key)) {
    return inflightCache.get(key);
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((result) => {
      inflightCache.delete(key);
      if (result && !result.error) {
        valueCache.set(key, {
          value: result,
          expiresAt: Date.now() + ttlMs,
        });
      }
      return result;
    })
    .catch((err) => {
      inflightCache.delete(key);
      throw err;
    });

  inflightCache.set(key, promise);
  return promise;
}

export function clearPublicQueryCache(prefix = '') {
  if (!prefix) {
    valueCache.clear();
    return;
  }
  for (const key of valueCache.keys()) {
    if (key.startsWith(prefix)) {
      valueCache.delete(key);
    }
  }
}
