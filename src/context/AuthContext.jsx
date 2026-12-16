import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js';
import {
  fetchActiveAdminProfile,
  signOutAdmin,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const supabaseReady = isSupabaseConfigured();
  const [status, setStatus] = useState(
    supabaseReady ? 'loading' : 'unconfigured'
  );
  const [user, setUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);

  const hadAuthenticatedSessionRef = useRef(false);
  const manualSignOutRef = useRef(false);

  const resolveSession = useCallback(async (session, eventName = '') => {
    if (eventName === 'PASSWORD_RECOVERY') {
      setPasswordRecoveryMode(true);
    }

    if (!session?.user) {
      if (hadAuthenticatedSessionRef.current && !manualSignOutRef.current) {
        setSessionExpired(true);
      }
      hadAuthenticatedSessionRef.current = false;
      manualSignOutRef.current = false;
      setUser(null);
      setAdminProfile(null);
      setStatus('unauthenticated');
      return;
    }

    hadAuthenticatedSessionRef.current = true;
    setSessionExpired(false);
    setUser(session.user);
    setStatus('loading');

    const adminCheck = await fetchActiveAdminProfile(session.user.id);
    if (adminCheck.authorized) {
      setAdminProfile(adminCheck.profile);
      setStatus('authorized');
    } else {
      setAdminProfile(null);
      setStatus('unauthorized');
    }
  }, []);

  useEffect(() => {
    if (!supabaseReady) {
      setStatus('unconfigured');
      return undefined;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        resolveSession(data?.session || null, 'INITIAL_SESSION');
      })
      .catch(() => {
        if (!active) return;
        setStatus('unauthenticated');
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      resolveSession(session, event);
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [supabaseReady, resolveSession]);

  const signOut = useCallback(async () => {
    manualSignOutRef.current = true;
    setPasswordRecoveryMode(false);
    const result = await signOutAdmin();
    setSessionExpired(false);
    return result;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!supabaseReady) return;
    const { data } = await supabase.auth.getSession();
    await resolveSession(data?.session || null);
  }, [supabaseReady, resolveSession]);

  const value = {
    status,
    user,
    adminProfile,
    isAuthenticated: Boolean(user),
    isAuthorizedAdmin: status === 'authorized',
    sessionExpired,
    passwordRecoveryMode,
    supabaseReady,
    signOut,
    refreshProfile,
    clearSessionExpired: () => setSessionExpired(false),
    clearPasswordRecoveryMode: () => setPasswordRecoveryMode(false),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
