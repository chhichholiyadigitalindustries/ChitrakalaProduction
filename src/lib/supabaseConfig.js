const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL?.trim() || '';
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim() || '';

const hasValidUrl = (() => {
  if (!SUPABASE_URL) return false;
  try {
    const parsed = new URL(SUPABASE_URL);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.hostname.includes('REPLACE-WITH')
    );
  } catch {
    return false;
  }
})();

const hasSecretKeyPrefix = SUPABASE_ANON_KEY.startsWith('sb_secret_');
const hasValidKeyFormat =
  !hasSecretKeyPrefix &&
  (SUPABASE_ANON_KEY.startsWith('sb_publishable_') ||
    SUPABASE_ANON_KEY.length >= 20);

export const supabaseConfigured = Boolean(
  SUPABASE_URL && SUPABASE_ANON_KEY && hasValidUrl && hasValidKeyFormat
);

export function isSupabaseConfigured() {
  return supabaseConfigured;
}

export function getSupabasePublicConfig() {
  if (!isSupabaseConfigured()) return null;
  return {
    url: SUPABASE_URL.replace(/\/$/, ''),
    anonKey: SUPABASE_ANON_KEY,
  };
}

export function getSupabaseStatus() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return {
      configured: false,
      reason: 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY.',
    };
  }
  if (!hasValidUrl) {
    return {
      configured: false,
      reason: 'VITE_SUPABASE_URL must be a valid HTTP(S) Supabase project URL.',
    };
  }
  if (hasSecretKeyPrefix) {
    return {
      configured: false,
      reason:
        'Secret key detected in VITE_SUPABASE_ANON_KEY. Only use the public/publishable key in frontend code.',
    };
  }
  if (!hasValidKeyFormat) {
    return {
      configured: false,
      reason:
        'VITE_SUPABASE_ANON_KEY does not match a valid Supabase publishable or anon key.',
    };
  }
  return {
    configured: true,
    reason: 'Supabase client initialized with public/publishable key.',
  };
}

let clientPromise = null;

/**
 * Lazily loads the full @supabase/supabase-js client only when configured and needed,
 * keeping public initial bundles lightweight.
 */
export async function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  if (!clientPromise) {
    clientPromise = import('./supabaseClient.js').then((mod) => mod.supabase);
  }
  return clientPromise;
}
