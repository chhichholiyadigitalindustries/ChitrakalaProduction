import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { sendAdminPasswordReset } from '../../services/authService.js';
import {
  loadAdminCmsState,
  saveGlobalSetting,
  saveSeoSettings,
} from '../../services/admin/adminCmsService.js';
import CmsImageField from '../../components/admin/CmsImageField.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

const SEO_PAGE_LABELS = [
  { key: 'home', label: 'Home Page' },
  { key: 'about', label: 'About / Studio Page' },
  { key: 'director', label: 'Director Profile Page' },
  { key: 'portfolio', label: 'Weddings & Portfolio Page' },
  { key: 'films', label: 'Films & Videos Page' },
  { key: 'blog', label: 'Blog Index Page' },
  { key: 'contact', label: 'Contact Page' },
];

export default function AdminSettingsPage() {
  const navigate = useNavigate();
  const { user, adminProfile, signOut } = useAuth();
  const { pushToast } = useToast();

  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [branding, setBranding] = useState({});
  const [announcement, setAnnouncement] = useState({});
  const [layout, setLayout] = useState({});
  const [animations, setAnimations] = useState({});
  const [seo, setSeo] = useState({ ogImageUrl: '', pages: {} });

  const [saving, setSaving] = useState(null);
  const [sendingReset, setSendingReset] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    const res = await loadAdminCmsState();
    setConfigured(res.configured);
    setBranding(res.branding || {});
    setAnnouncement(res.announcement || {});
    setLayout(res.layout || {});
    setAnimations(res.animations || {});
    setSeo(res.seo || { ogImageUrl: '', pages: {} });
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveSetting = async (key, value, label) => {
    setSaving(key);
    const res = await saveGlobalSetting(key, value);
    setSaving(null);
    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({ title: 'Published', message: `${label} updated in Supabase.` });
  };

  const handleSaveSeo = async (e) => {
    e.preventDefault();
    setSaving('site_seo');
    const res = await saveSeoSettings({ seo, publish: true });
    setSaving(null);
    if (!res.ok) {
      pushToast({ title: 'SEO Save Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: 'SEO Settings Updated',
      message: 'Page titles, meta descriptions, and OG sharing image published.',
    });
  };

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

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const updateSeoPage = (pageKey, field, val) => {
    setSeo((prev) => ({
      ...prev,
      pages: {
        ...(prev.pages || {}),
        [pageKey]: {
          ...((prev.pages || {})[pageKey] || {}),
          [field]: val,
        },
      },
    }));
  };

  return (
    <>
      <PageMeta
        title="Website, SEO & Animation Settings | Admin"
        description="Central website branding, logo, favicon, announcement bar, SEO, animations, and admin account settings."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Global Control Center</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Website, SEO &amp; Animations
          </h1>
        </div>
      </div>

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '320px' }} />
      ) : (
        <div style={{ display: 'grid', gap: '1.75rem' }}>
          {/* 1. Website Branding, Logo, Favicon & Footer */}
          <form
            className="admin-panel"
            onSubmit={async (e) => {
              e.preventDefault();
              await handleSaveSetting('site_branding', branding, 'Website Branding');
              if (branding.tagline) {
                await saveGlobalSetting('studio_tagline', { text: branding.tagline });
              }
            }}
          >
            <div className="admin-panel__head">
              <h2 className="heading-md">Website Branding, Logo &amp; Footer</h2>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={saving === 'site_branding' || !configured}
              >
                {saving === 'site_branding' ? 'Saving…' : 'Save Branding'}
              </button>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Website Display Name</label>
                <input
                  className="field__control"
                  value={branding.displayName || ''}
                  onChange={(e) =>
                    setBranding((p) => ({ ...p, displayName: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field__label">Studio Tagline</label>
                <input
                  className="field__control"
                  value={branding.tagline || ''}
                  onChange={(e) =>
                    setBranding((p) => ({ ...p, tagline: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Wordmark Title (if no Logo Image)</label>
                <input
                  className="field__control"
                  value={branding.brandTitle || ''}
                  onChange={(e) =>
                    setBranding((p) => ({ ...p, brandTitle: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field__label">Wordmark Subtitle</label>
                <input
                  className="field__control"
                  value={branding.brandSub || ''}
                  onChange={(e) =>
                    setBranding((p) => ({ ...p, brandSub: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="form-row-two">
              <CmsImageField
                id="brand-logo"
                label="Website Logo Image (Optional)"
                value={branding.logoUrl}
                onChange={(val) => setBranding((p) => ({ ...p, logoUrl: val }))}
                folder="branding"
                helperText="Leave empty to display the editorial wordmark."
              />
              <CmsImageField
                id="brand-favicon"
                label="Browser Favicon"
                value={branding.faviconUrl}
                onChange={(val) => setBranding((p) => ({ ...p, faviconUrl: val }))}
                folder="branding"
                defaultValue="/favicon.svg"
              />
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Footer Studio Summary</label>
                <textarea
                  className="field__control field__textarea"
                  style={{ minHeight: '76px' }}
                  value={branding.footerDescription || ''}
                  onChange={(e) =>
                    setBranding((p) => ({ ...p, footerDescription: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field__label">Copyright Text (Optional)</label>
                <input
                  className="field__control"
                  value={branding.copyrightText || ''}
                  onChange={(e) =>
                    setBranding((p) => ({ ...p, copyrightText: e.target.value }))
                  }
                  placeholder="© 2026 Chitrakala Production"
                />
              </div>
            </div>
          </form>

          {/* 2. Animation System Controls */}
          <form
            className="admin-panel"
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveSetting('site_animations', animations, 'Animation Settings');
            }}
          >
            <div className="admin-panel__head">
              <h2 className="heading-md">Animation System Controls</h2>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={saving === 'site_animations' || !configured}
              >
                {saving === 'site_animations' ? 'Saving…' : 'Save Animation Settings'}
              </button>
            </div>

            <div className="admin-auth-row" style={{ flexWrap: 'wrap', gap: '1.5rem' }}>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={animations.enabled !== false}
                  onChange={(e) =>
                    setAnimations((p) => ({ ...p, enabled: e.target.checked }))
                  }
                />
                <span>Enable Public Website Animations</span>
              </label>

              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={animations.parallaxEnabled !== false}
                  onChange={(e) =>
                    setAnimations((p) => ({
                      ...p,
                      parallaxEnabled: e.target.checked,
                    }))
                  }
                />
                <span>Enable Hero Background Parallax (Desktop)</span>
              </label>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="anim-intensity">
                  Animation Intensity
                </label>
                <select
                  id="anim-intensity"
                  className="field__control"
                  value={animations.intensity || 'balanced'}
                  onChange={(e) =>
                    setAnimations((p) => ({ ...p, intensity: e.target.value }))
                  }
                >
                  <option value="subtle">Subtle (Minimal movement)</option>
                  <option value="balanced">Balanced (Recommended editorial)</option>
                  <option value="cinematic">Cinematic (Deeper silk masks)</option>
                </select>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="anim-speed">
                  Transition Speed
                </label>
                <select
                  id="anim-speed"
                  className="field__control"
                  value={animations.speed || 'normal'}
                  onChange={(e) =>
                    setAnimations((p) => ({ ...p, speed: e.target.value }))
                  }
                >
                  <option value="slow">Slow &amp; Measured</option>
                  <option value="normal">Normal (Balanced)</option>
                  <option value="crisp">Crisp &amp; Fast</option>
                </select>
              </div>
            </div>
          </form>

          {/* 3. Announcement Bar & Header/Footer Visibility */}
          <div className="admin-panels-two">
            <form
              className="admin-panel"
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveSetting(
                  'site_announcement',
                  announcement,
                  'Announcement Bar'
                );
              }}
            >
              <div className="admin-panel__head">
                <h2 className="heading-md">Announcement Bar</h2>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={saving === 'site_announcement' || !configured}
                >
                  {saving === 'site_announcement' ? 'Saving…' : 'Save'}
                </button>
              </div>

              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(announcement.enabled)}
                  onChange={(e) =>
                    setAnnouncement((p) => ({ ...p, enabled: e.target.checked }))
                  }
                />
                <span>Show Announcement Banner Above Header</span>
              </label>

              <div className="field">
                <label className="field__label">Announcement Message</label>
                <input
                  className="field__control"
                  value={announcement.text || ''}
                  onChange={(e) =>
                    setAnnouncement((p) => ({ ...p, text: e.target.value }))
                  }
                  placeholder="e.g. Booking winter 2026 wedding dates across Haryana & Delhi NCR."
                />
              </div>

              <div className="form-row-two">
                <div className="field">
                  <label className="field__label">Optional Link Label</label>
                  <input
                    className="field__control"
                    value={announcement.ctaLabel || ''}
                    onChange={(e) =>
                      setAnnouncement((p) => ({ ...p, ctaLabel: e.target.value }))
                    }
                    placeholder="Enquire"
                  />
                </div>
                <div className="field">
                  <label className="field__label">Link Destination</label>
                  <input
                    className="field__control"
                    value={announcement.ctaHref || '/contact'}
                    onChange={(e) =>
                      setAnnouncement((p) => ({ ...p, ctaHref: e.target.value }))
                    }
                  />
                </div>
              </div>
            </form>

            <form
              className="admin-panel"
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveSetting('site_layout', layout, 'Header & Footer Visibility');
              }}
            >
              <div className="admin-panel__head">
                <h2 className="heading-md">Header &amp; Footer Visibility</h2>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={saving === 'site_layout' || !configured}
                >
                  {saving === 'site_layout' ? 'Saving…' : 'Save'}
                </button>
              </div>

              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={layout.showHeader !== false}
                  onChange={(e) =>
                    setLayout((p) => ({ ...p, showHeader: e.target.checked }))
                  }
                />
                <span>Show Public Site Header</span>
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={layout.showHeaderCta !== false}
                  onChange={(e) =>
                    setLayout((p) => ({ ...p, showHeaderCta: e.target.checked }))
                  }
                />
                <span>Show Header "Enquire Now" Button</span>
              </label>
              <div className="field">
                <label className="field__label">Header CTA Text</label>
                <input
                  className="field__control"
                  value={layout.headerCtaLabel || 'Enquire Now'}
                  onChange={(e) =>
                    setLayout((p) => ({ ...p, headerCtaLabel: e.target.value }))
                  }
                />
              </div>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={layout.showFooter !== false}
                  onChange={(e) =>
                    setLayout((p) => ({ ...p, showFooter: e.target.checked }))
                  }
                />
                <span>Show Site Footer</span>
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={layout.showFooterOfferings !== false}
                  onChange={(e) =>
                    setLayout((p) => ({
                      ...p,
                      showFooterOfferings: e.target.checked,
                    }))
                  }
                />
                <span>Show Offerings Column in Footer</span>
              </label>
            </form>
          </div>

          {/* 4. SEO Settings Per Page & Open Graph Image */}
          <form className="admin-panel" onSubmit={handleSaveSeo}>
            <div className="admin-panel__head">
              <h2 className="heading-md">SEO Titles, Meta Descriptions &amp; Open Graph</h2>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={saving === 'site_seo' || !configured}
              >
                {saving === 'site_seo' ? 'Saving…' : 'Publish SEO Settings'}
              </button>
            </div>

            <CmsImageField
              id="seo-og-img"
              label="Default Social Sharing Preview Image (Open Graph)"
              value={seo.ogImageUrl}
              onChange={(val) => setSeo((p) => ({ ...p, ogImageUrl: val }))}
              defaultValue="/studio-media/full/5d3a1630.webp"
              folder="seo"
            />

            <div style={{ display: 'grid', gap: '1.15rem', marginTop: '0.5rem' }}>
              {SEO_PAGE_LABELS.map(({ key, label }) => {
                const pageSeo = seo.pages?.[key] || {};
                return (
                  <div
                    key={key}
                    style={{
                      paddingTop: '1rem',
                      borderTop: '1px solid var(--border-dark)',
                      display: 'grid',
                      gap: '0.75rem',
                    }}
                  >
                    <span className="eyebrow">{label}</span>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">SEO Title</label>
                        <input
                          className="field__control"
                          value={pageSeo.title || ''}
                          onChange={(e) =>
                            updateSeoPage(key, 'title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Meta Description</label>
                        <input
                          className="field__control"
                          value={pageSeo.description || ''}
                          onChange={(e) =>
                            updateSeoPage(key, 'description', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </form>

          {/* 5. Admin Profile & Security */}
          <div className="admin-panels-two">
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
              </div>
            </section>

            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2 className="heading-md">Security &amp; Session Management</h2>
              </div>
              <p className="body-copy" style={{ fontSize: '0.9rem' }}>
                Send a Supabase password recovery email to update your administrator credentials or end this session.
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
          </div>
        </div>
      )}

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
