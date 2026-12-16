import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendAdminPasswordReset } from '../../services/authService.js';
import BrandMark from '../../components/ui/BrandMark.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSent(false);

    const res = await sendAdminPasswordReset(email);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setSent(true);
  };

  return (
    <>
      <PageMeta
        title="Admin Password Recovery"
        description="Request a password reset email for Chitrakala Production studio administration."
        robots="noindex, nofollow"
      />

      <main className="admin-auth-shell surface-obsidian">
        <div className="admin-auth-card">
          <div style={{ display: 'grid', gap: '0.9rem' }}>
            <BrandMark showMonogram />
            <span className="eyebrow">Password Recovery</span>
            <h1 className="heading-lg">Reset studio password</h1>
            <p className="body-copy" style={{ fontSize: '0.92rem' }}>
              Enter your registered administrator email. If an account exists,
              Supabase will send a secure recovery link.
            </p>
          </div>

          {sent && (
            <div className="form-status" role="status">
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>
                Recovery Email Dispatched
              </strong>
              <p className="body-copy" style={{ fontSize: '0.86rem' }}>
                Check your inbox for a password reset link pointing back to this
                studio portal.
              </p>
            </div>
          )}

          {error && (
            <div className="form-status" role="alert">
              <p className="body-copy" style={{ fontSize: '0.88rem', color: 'var(--text-ivory)' }}>
                {error}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: 'grid', gap: '1.25rem' }}
          >
            <div className="field">
              <label htmlFor="reset-email" className="field__label">
                Administrator Email
              </label>
              <input
                id="reset-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className="field__control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@studio-domain"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
              style={{ width: '100%' }}
            >
              {submitting ? 'Sending Link…' : 'Send Recovery Link'}
            </button>
          </form>

          <div className="admin-auth-footer">
            <Link to="/admin/login" className="footer-link">
              ← Back to Login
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
