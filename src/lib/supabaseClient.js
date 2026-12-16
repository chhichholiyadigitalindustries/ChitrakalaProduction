import { createClient } from '@supabase/supabase-js';
import {
  getSupabasePublicConfig,
  getSupabaseStatus,
  isSupabaseConfigured,
  supabaseConfigured,
} from './supabaseConfig.js';

export {
  getSupabasePublicConfig,
  getSupabaseStatus,
  isSupabaseConfigured,
  supabaseConfigured,
};

const PERSISTENCE_PREF_KEY = 'chitrakala_auth_persistence';

function getPreferredStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const pref = window.localStorage.getItem(PERSISTENCE_PREF_KEY);
    return pref === 'session' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function getRememberSessionPreference() {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(PERSISTENCE_PREF_KEY) !== 'session';
  } catch {
    return true;
  }
}

export function setRememberSessionPreference(remember) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PERSISTENCE_PREF_KEY,
      remember ? 'local' : 'session'
    );
  } catch {
    // Ignore storage restriction errors
  }
}

/**
 * Delegates Supabase JS internal session management to localStorage (when
 * "Remember session" is selected) or sessionStorage (current tab session only).
 * Application code never manually reads or writes auth tokens or passwords.
 */
const supabaseAuthStorage = {
  getItem(key) {
    if (typeof window === 'undefined') return null;
    try {
      const preferred = getPreferredStorage();
      return (
        preferred?.getItem(key) ??
        window.sessionStorage.getItem(key) ??
        window.localStorage.getItem(key) ??
        null
      );
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    if (typeof window === 'undefined') return;
    try {
      const preferred = getPreferredStorage();
      preferred?.setItem(key, value);
      const other =
        preferred === window.localStorage
          ? window.sessionStorage
          : window.localStorage;
      other.removeItem(key);
    } catch {
      // Ignore storage restriction errors
    }
  },
  removeItem(key) {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage restriction errors
    }
  },
};

const publicConfig = getSupabasePublicConfig();

export const supabase = publicConfig
  ? createClient(publicConfig.url, publicConfig.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: supabaseAuthStorage,
      },
    })
  : null;

/**
 * Verifies live Supabase connectivity using harmless read-only checks.
 * Distinguishes valid authentication on a fresh project (tables pending)
 * from invalid credentials or unreachable endpoints.
 */
export async function checkDatabaseConnection() {
  const cfg = getSupabasePublicConfig();
  if (!cfg || !supabase) {
    return {
      status: 'not_configured',
      message: getSupabaseStatus().reason,
    };
  }

  try {
    const [{ error, status }, authRes] = await Promise.all([
      supabase.from('services').select('id').limit(1),
      fetch(`${cfg.url}/auth/v1/settings`, {
        headers: { apikey: cfg.anonKey },
      }),
    ]);

    if (authRes.status === 401 || status === 401) {
      return {
        status: 'error',
        message: 'Invalid Supabase API key (HTTP 401).',
        code: '401',
      };
    }

    if (error) {
      if (error.code === 'PGRST205' && authRes.ok) {
        return {
          status: 'connected_no_tables',
          message:
            'Connected to Supabase project and verified publishable key, but database tables have not been created yet.',
          code: error.code,
        };
      }
      return {
        status: 'error',
        message: error.message,
        code: error.code || null,
      };
    }

    return {
      status: 'connected',
      message: 'Connected to Supabase PostgreSQL.',
    };
  } catch (err) {
    return {
      status: 'error',
      message: err?.message || 'Unable to reach Supabase project.',
      code: null,
    };
  }
}
