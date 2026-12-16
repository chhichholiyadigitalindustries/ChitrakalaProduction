import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRememberSessionPreference } from '../../lib/supabaseClient.js';
import { signInAdmin } from '../../services/authService.js';
import BrandMark from '../../components/ui/BrandMark.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    status,
    user,
    supabaseReady,
    sessionExpired,
    clearSessionExpired,
    signOut,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(() =>
    getRememberSessionPreference()
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTarget =
    location.state?.from?.pathname || '/admin/dashboard';
  const expiredBanner = Boolean(
    sessionExpired || location.state?.sessionExpired
  );
  const unauthorizedBanner = Boolean(
    status === 'unauthorized' || location.state?.unauthorized
  );

  if (status === 'authorized') {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    clearSessionExpired();

    const result = await signInAdmin({
      email,
      password,
      rememberSession,
    });

    setSubmitting(false);

    if (!result.ok) {
      setFieldErrors(result.errors || {});
      setFormError(result.error || null);
      return;
    }

    setFieldErrors({});
    navigate(redirectTarget, { replace: true });
  };

  return (
    <>
      <PageMeta
        title="Studio Admin Login"
        description="Restricted administrator sign-in for Chitrakala Production."
        robots="noindex, nofollow"
      />

      <main className="admin-auth-shell surface-obsidian">
        <div className="admin-auth-card">
          <div style={{ display: 'grid', gap: '0.9rem' }}>
            <BrandMark showMonogram />
            <span className="eyebrow">Studio Administration</span>
            <h1 className="heading-lg">Sign in to Admin Portal</h1>
            <p className="body-copy" style={{ fontSize: '0.92rem' }}>
              Restricted to authorized Chitrakala Production studio
              administrators.
            </p>
          </div>

          {!supabaseReady && (
            <div className="form-status" role="status">
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>
                Supabase Configuration Required
              </strong>
              <p className="body-copy" style={{ fontSize: '0.86rem' }}>
                Set <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code>{' '}
                and run the SQL migrations in <code>supabase/migrations/</code>{' '}
                before signing in.
              </p>
            </div>
          )}

          {expiredBanner && (
            <div className="form-status" role="status">
              <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                Your previous session ended or expired. Please sign in again.
              </p>
            </div>
          )}

          {unauthorizedBanner && !formError && (
            <div className="form-status" role="alert">
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>
                Access Denied
              </strong>
              <p className="body-copy" style={{ fontSize: '0.86rem' }}>
                {user?.email ? (
                  <>
                    Signed in as <strong>{user.email}</strong>, but this account
                    does not have active administrator access in{' '}
                    <code>admin_users</code>.
                  </>
                ) : (
                  'This account is not listed as an active studio administrator.'
                )}
              </p>
              {user && (
                <div style={{ marginTop: '0.5rem' }}>
                  <button type="button" className="btn" onClick={signOut}>
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}

          {formError && (
            <div className="form-status" role="alert">
              <p className="body-copy" style={{ fontSize: '0.88rem', color: 'var(--text-ivory)' }}>
                {formError}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: 'grid', gap: '1.25rem' }}
            aria-label="Administrator login form"
          >
            <div className="field">
              <label htmlFor="admin-email" className="field__label">
                Studio Email
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className="field__control"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((p) => ({ ...p, email: undefined }));
                  }
                }}
                placeholder="admin@studio-domain"
                aria-invalid={Boolean(fieldErrors.email)}
                required
              />
              {fieldErrors.email && (
                <span className="field__error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="admin-password" className="field__label">
                Password
              </label>
              <div className="admin-password-wrap">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="field__control"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((p) => ({ ...p, password: undefined }));
                    }
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  required
                />
                <button
                  type="button"
                  className="admin-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field__error">{fieldErrors.password}</span>
              )}
            </div>

            <div className="admin-auth-row">
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                />
                <span>Remember session</span>
              </label>

              <Link
                to="/admin/forgot-password"
                className="link-editorial"
                style={{ fontSize: '0.68rem' }}
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
              style={{ width: '100%' }}
            >
              {submitting ? 'Signing In…' : 'Sign In'}
            </button>
          </form>

          <div className="admin-auth-footer">
            <Link to="/" className="footer-link">
              ← Return to Public Website
            </Link>
            <span>Protected by Supabase Auth &amp; RLS</span>
          </div>
        </div>
      </main>
    </>
  );
}
