import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { updateAdminPassword } from '../../services/authService.js';
import BrandMark from '../../components/ui/BrandMark.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const {
    isAuthenticated,
    passwordRecoveryMode,
    supabaseReady,
    clearPasswordRecoveryMode,
  } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [updated, setUpdated] = useState(false);

  const canReset = supabaseReady && (isAuthenticated || passwordRecoveryMode);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await updateAdminPassword(password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    clearPasswordRecoveryMode();
    setUpdated(true);
  };

  return (
    <>
      <PageMeta
        title="Set New Admin Password"
        description="Complete administrator password reset for Chitrakala Production."
        robots="noindex, nofollow"
      />

      <main className="admin-auth-shell surface-obsidian">
        <div className="admin-auth-card">
          <div style={{ display: 'grid', gap: '0.9rem' }}>
            <BrandMark showMonogram />
            <span className="eyebrow">Account Security</span>
            <h1 className="heading-lg">Set a new password</h1>
          </div>

          {!canReset && !updated ? (
            <div className="form-status" role="status">
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>
                Recovery Session Required
              </strong>
              <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                Open this page from a valid Supabase password reset email link
                to set a new password.
              </p>
              <div className="admin-auth-actions" style={{ marginTop: '0.5rem' }}>
                <Link to="/admin/forgot-password" className="btn btn--primary">
                  Request Reset Link
                </Link>
                <Link to="/admin/login" className="btn">
                  Back to Login
                </Link>
              </div>
            </div>
          ) : updated ? (
            <div className="form-status" role="status">
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>
                Password Updated
              </strong>
              <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                Your administrator password has been updated securely.
              </p>
              <div className="admin-auth-actions" style={{ marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => navigate('/admin', { replace: true })}
                >
                  Continue to Admin Portal
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              style={{ display: 'grid', gap: '1.25rem' }}
            >
              {error && (
                <div className="form-status" role="alert">
                  <p className="body-copy" style={{ fontSize: '0.88rem', color: 'var(--text-ivory)' }}>
                    {error}
                  </p>
                </div>
              )}

              <div className="field">
                <label htmlFor="new-password" className="field__label">
                  New Password (min. 8 characters)
                </label>
                <div className="admin-password-wrap">
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="field__control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="confirm-password" className="field__label">
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="field__control"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn--primary"
                disabled={submitting}
                style={{ width: '100%' }}
              >
                {submitting ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          )}

          <div className="admin-auth-footer">
            <Link to="/admin/login" className="footer-link">
              ← Admin Login
            </Link>
            <Link to="/" className="footer-link">
              Public Website
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
