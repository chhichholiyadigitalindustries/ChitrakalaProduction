import {
  isSupabaseConfigured,
  setRememberSessionPreference,
  supabase,
} from '../lib/supabaseClient.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN'];

export function validateLoginCredentials({ email, password }) {
  const errors = {};
  if (!email || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please enter a valid studio email address.';
  }
  if (!password || password.length < 6) {
    errors.password = 'Please enter your password.';
  }
  return errors;
}

function isNetworkFailure(error) {
  if (!error) return false;
  const name = (error.name || '').toLowerCase();
  const msg = (error.message || '').toLowerCase();
  return (
    name === 'authretryablefetcherror' ||
    error.status === 0 ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('err_name_not_resolved') ||
    msg.includes('fetch failed') ||
    msg.includes('load failed') ||
    msg.includes('econnrefused') ||
    msg.includes('enotfound') ||
    msg.includes('etimedout') ||
    msg.includes('timed out')
  );
}

function mapAuthErrorMessage(error) {
  if (isNetworkFailure(error)) {
    return 'Network error: unable to reach the authentication server. Please check your internet connection and verify the Supabase project URL.';
  }
  const msg = (error?.message || '').toLowerCase();
  if (
    msg.includes('invalid login credentials') ||
    msg.includes('invalid_credentials')
  ) {
    return 'Incorrect email or password. Please verify your studio credentials and try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'This email address has not been confirmed yet. Check your inbox or Supabase Authentication settings.';
  }
  if (msg.includes('too many requests') || msg.includes('rate limit')) {
    return 'Too many login attempts. Please wait a few minutes before trying again.';
  }
  if (error?.status >= 500) {
    return 'Authentication service is temporarily unavailable. Please try again shortly.';
  }
  return error?.message || 'Authentication could not be completed. Please try again.';
}

/**
 * Queries `public.admin_users` on the server to verify the authenticated user
 * holds an active SUPER_ADMIN or ADMIN role (`is_active = true`).
 * Supports schemas where the Auth UID is stored in `user_id` or `id`.
 */
export async function fetchActiveAdminProfile(userId) {
  if (!isSupabaseConfigured() || !supabase || !userId) {
    return { authorized: false, profile: null, error: null };
  }

  try {
    let res = await supabase
      .from('admin_users')
      .select('id, user_id, email, role, is_active, created_at')
      .or(`user_id.eq.${userId},id.eq.${userId}`)
      .eq('is_active', true)
      .maybeSingle();

    // Fallback in case a minimal `admin_users` table stores Auth UID strictly in `id`
    if (res.error?.code === '42703') {
      res = await supabase
        .from('admin_users')
        .select('id, email, role, is_active, created_at')
        .eq('id', userId)
        .eq('is_active', true)
        .maybeSingle();
    }

    if (res.error) {
      return {
        authorized: false,
        profile: null,
        error: isNetworkFailure(res.error)
          ? 'Network error while verifying administrator permissions. Please check your connection and try again.'
          : res.error.message || 'Unable to verify administrator privileges.',
      };
    }

    const data = res.data;
    if (!data || data.is_active !== true || !ALLOWED_ROLES.includes(data.role)) {
      return { authorized: false, profile: null, error: null };
    }

    return { authorized: true, profile: data, error: null };
  } catch (err) {
    return {
      authorized: false,
      profile: null,
      error: isNetworkFailure(err)
        ? 'Network error while verifying administrator permissions. Please check your connection and try again.'
        : err?.message || 'Unable to verify administrator privileges.',
    };
  }
}

export async function signInAdmin({ email, password, rememberSession = true }) {
  const errors = validateLoginCredentials({ email, password });
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, error: null };
  }

  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      notConfigured: true,
      errors: {},
      error:
        'Supabase authentication is not configured yet. Add valid VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY settings.',
    };
  }

  setRememberSessionPreference(Boolean(rememberSession));

  let data = null;
  let error = null;
  try {
    const res = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    data = res.data;
    error = res.error;
  } catch (err) {
    return {
      ok: false,
      networkError: isNetworkFailure(err),
      errors: {},
      error: mapAuthErrorMessage(err),
    };
  }

  if (error || !data?.user) {
    return {
      ok: false,
      networkError: isNetworkFailure(error),
      errors: {},
      error: mapAuthErrorMessage(error),
    };
  }

  const adminCheck = await fetchActiveAdminProfile(data.user.id);
  if (adminCheck.error) {
    await supabase.auth.signOut().catch(() => {});
    return {
      ok: false,
      errors: {},
      error: adminCheck.error,
    };
  }

  if (!adminCheck.authorized) {
    await supabase.auth.signOut().catch(() => {});
    return {
      ok: false,
      unauthorized: true,
      errors: {},
      error:
        'Access denied. This account is not registered as an active studio administrator.',
    };
  }

  return {
    ok: true,
    user: data.user,
    session: data.session,
    adminProfile: adminCheck.profile,
    errors: {},
    error: null,
  };
}

export async function signOutAdmin() {
  if (!isSupabaseConfigured() || !supabase) {
    return { ok: true, error: null };
  }
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { ok: false, error: mapAuthErrorMessage(error) };
    }
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: mapAuthErrorMessage(err) };
  }
}

export async function sendAdminPasswordReset(email) {
  if (!email || !EMAIL_REGEX.test(email.trim())) {
    return {
      ok: false,
      error: 'Please enter a valid studio email address.',
    };
  }

  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      notConfigured: true,
      error:
        'Supabase authentication is not configured yet. Password recovery requires live Supabase credentials.',
    };
  }

  const basePath = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}${basePath}/admin/reset-password`
      : undefined;

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      redirectTo ? { redirectTo } : undefined
    );

    if (error) {
      return {
        ok: false,
        error: mapAuthErrorMessage(error),
      };
    }

    return {
      ok: true,
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      error: mapAuthErrorMessage(err),
    };
  }
}

export async function updateAdminPassword(newPassword) {
  if (!newPassword || newPassword.length < 8) {
    return {
      ok: false,
      error: 'Password must be at least 8 characters long.',
    };
  }

  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      notConfigured: true,
      error: 'Supabase authentication is not configured yet.',
    };
  }

  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return {
        ok: false,
        error: mapAuthErrorMessage(error),
      };
    }

    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error: mapAuthErrorMessage(err),
    };
  }
}
