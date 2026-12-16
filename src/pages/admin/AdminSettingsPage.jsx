import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { sendAdminPasswordReset } from '../../services/authService.js';
import {
  loadWebsiteContentBundle,
  upsertWebsiteSetting,
} from '../../services/admin/adminContentService.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminSettingsPage() {
  const navigate = useNavigate();
  const { user, adminProfile, signOut } = useAuth();
  const { pushToast } = useToast();

  const [contactForm, setContactForm] = useState({
    phone: '',
    address: '',
    whatsapp_number: '',
  });
  const [socialForm, setSocialForm] = useState({
    instagram: '',
    youtube: '',
    facebook: '',
    reference_website: '',
  });
  const [saving, setSaving] = useState(null);
  const [sendingReset, setSendingReset] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const loadSettings = useCallback(async () => {
    const res = await loadWebsiteContentBundle();
    const s = res.settings || {};
    setContactForm({
      phone: s.public_contact?.phone || '',
      address: s.public_contact?.address || '',
      whatsapp_number: s.public_contact?.whatsapp_number || '',
    });
    setSocialForm({
      instagram: s.social_links?.instagram || '',
      youtube: s.social_links?.youtube || '',
      facebook: s.social_links?.facebook || '',
      reference_website: s.social_links?.reference_website || '',
    });
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handlePasswordReset = async () => {
    const targetEmail = adminProfile?.email || user?.email;
    if (!targetEmail) return;
    setSendingReset(true);
    const res = await sendAdminPasswordReset(targetEmail);
    setSendingReset(false);
    if (!res.ok) {
      pushToast({ title: 'Reset Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: 'Recovery Email Sent',
      message: `Password reset link sent to ${targetEmail}.`,
    });
  };

  const handleSaveSetting = async (key, value, label) => {
    setSaving(key);
    const res = await upsertWebsiteSetting(key, value);
    setSaving(null);
    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({ title: 'Saved', message: `${label} updated.` });
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <>
      <PageMeta
        title="Settings | Admin"
        description="Studio administrator account, security, and website settings."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Account &amp; Studio</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Settings
          </h1>
        </div>
      </div>

      <div className="admin-panels-two">
        {/* Admin Profile & Account Info (Role is strictly read-only from server) */}
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2 className="heading-md">Admin Profile &amp; Account</h2>
          </div>

          <div className="admin-meta-grid">
            <div>
              <span className="album-meta-item__label">Email</span>
              <div style={{ color: 'var(--text-ivory)' }}>
                {adminProfile?.email || user?.email}
              </div>
            </div>
            <div>
              <span className="album-meta-item__label">Assigned Role (Read-Only)</span>
              <div style={{ color: 'var(--accent-champagne)' }}>
                {adminProfile?.role || 'ADMIN'}
              </div>
            </div>
            <div>
              <span className="album-meta-item__label">Account Status</span>
              <div>{adminProfile?.is_active ? 'Active' : 'Inactive'}</div>
            </div>
            <div>
              <span className="album-meta-item__label">Provisioned</span>
              <div>
                {adminProfile?.created_at
                  ? new Date(adminProfile.created_at).toLocaleDateString('en-IN')
                  : '—'}
              </div>
            </div>
          </div>

          <p className="body-copy" style={{ fontSize: '0.84rem' }}>
            Administrator roles cannot be elevated from the client interface and
            are enforced by PostgreSQL Row Level Security.
          </p>
        </section>

        {/* Password Recovery & Session Management */}
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2 className="heading-md">Security &amp; Session Management</h2>
          </div>

          <p className="body-copy" style={{ fontSize: '0.9rem' }}>
            Send a Supabase password recovery email to update your administrator
            credentials or sign out of the current session.
          </p>

          <div className="admin-row-actions">
            <button
              type="button"
              className="btn"
              onClick={handlePasswordReset}
              disabled={sendingReset}
            >
              {sendingReset ? 'Sending…' : 'Send Password Recovery Email'}
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => setConfirmLogout(true)}
            >
              Sign Out Session
            </button>
          </div>
        </section>

        {/* Studio Contact Information */}
        <form
          className="admin-panel"
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveSetting(
              'public_contact',
              contactForm,
              'Studio Contact Information'
            );
          }}
        >
          <div className="admin-panel__head">
            <h2 className="heading-md">Studio Contact Information</h2>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={saving === 'public_contact'}
            >
              {saving === 'public_contact' ? 'Saving…' : 'Save Contact'}
            </button>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="set-phone">
              Phone
            </label>
            <input
              id="set-phone"
              className="field__control"
              value={contactForm.phone}
              onChange={(e) =>
                setContactForm((p) => ({ ...p, phone: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="set-wa">
              WhatsApp Number
            </label>
            <input
              id="set-wa"
              className="field__control"
              value={contactForm.whatsapp_number}
              onChange={(e) =>
                setContactForm((p) => ({
                  ...p,
                  whatsapp_number: e.target.value,
                }))
              }
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="set-addr">
              Address
            </label>
            <input
              id="set-addr"
              className="field__control"
              value={contactForm.address}
              onChange={(e) =>
                setContactForm((p) => ({ ...p, address: e.target.value }))
              }
            />
          </div>
        </form>

        {/* Website Social Links */}
        <form
          className="admin-panel"
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveSetting('social_links', socialForm, 'Social Links');
          }}
        >
          <div className="admin-panel__head">
            <h2 className="heading-md">Website Social Links</h2>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={saving === 'social_links'}
            >
              {saving === 'social_links' ? 'Saving…' : 'Save Links'}
            </button>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="set-ig">
              Instagram
            </label>
            <input
              id="set-ig"
              type="url"
              className="field__control"
              value={socialForm.instagram}
              onChange={(e) =>
                setSocialForm((p) => ({ ...p, instagram: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="set-yt">
              YouTube
            </label>
            <input
              id="set-yt"
              type="url"
              className="field__control"
              value={socialForm.youtube}
              onChange={(e) =>
                setSocialForm((p) => ({ ...p, youtube: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="set-fb">
              Facebook
            </label>
            <input
              id="set-fb"
              type="url"
              className="field__control"
              value={socialForm.facebook}
              onChange={(e) =>
                setSocialForm((p) => ({ ...p, facebook: e.target.value }))
              }
            />
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign Out"
        message="End your current administrator session?"
        confirmLabel="Sign Out"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </>
  );
}
