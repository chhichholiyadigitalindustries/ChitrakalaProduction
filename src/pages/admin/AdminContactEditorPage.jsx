import { useCallback, useEffect, useState } from 'react';
import {
  loadAdminCmsState,
  saveContactCms,
} from '../../services/admin/adminCmsService.js';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminContactEditorPage() {
  const { pushToast } = useToast();
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await loadAdminCmsState();
    setConfigured(res.configured);
    setForm(res.contact || {});
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setField = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const handleSave = async (publish) => {
    setSaving(publish ? 'publish' : 'draft');
    const res = await saveContactCms({ contactData: form, publish });
    setSaving(null);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: publish ? 'Contact Details Published' : 'Contact Draft Saved',
      message: publish
        ? 'Updated phone, address, social links, and Contact page are now live.'
        : 'Draft saved. Preview before publishing.',
    });
  };

  const openPreview = () => {
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
    window.open(`${base}/contact?cms_preview=1`, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <PageMeta
        title="Contact Information | Admin"
        description="Manage studio phone, WhatsApp, email, address, hours, maps link, social links, and Contact page copy."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Studio Contact &amp; Links</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Contact Information
          </h1>
        </div>
        <div className="admin-row-actions">
          <button type="button" className="btn" onClick={openPreview}>
            Preview Draft ↗
          </button>
          <button
            type="button"
            className="btn"
            disabled={Boolean(saving) || !configured}
            onClick={() => handleSave(false)}
          >
            {saving === 'draft' ? 'Saving…' : 'Save Draft'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={Boolean(saving) || !configured}
            onClick={() => handleSave(true)}
          >
            {saving === 'publish' ? 'Publishing…' : 'Publish Live'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '300px' }} />
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <section className="admin-panel">
            <h2 className="heading-md">Studio Contact Details</h2>
            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Phone Number</label>
                <input
                  className="field__control"
                  value={form.phone || ''}
                  onChange={(e) => setField('phone', e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label">WhatsApp Number (Digits)</label>
                <input
                  className="field__control"
                  value={form.whatsappNumber || ''}
                  onChange={(e) => setField('whatsappNumber', e.target.value)}
                  placeholder="919812362098"
                />
              </div>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Email Address</label>
                <input
                  type="email"
                  className="field__control"
                  value={form.email || ''}
                  onChange={(e) => setField('email', e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label">Opening Hours</label>
                <input
                  className="field__control"
                  value={form.openingHours || ''}
                  onChange={(e) => setField('openingHours', e.target.value)}
                  placeholder="e.g. Mon – Sat, 10:00 AM – 7:00 PM (optional)"
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label">Full Studio Address</label>
              <input
                className="field__control"
                value={form.address || ''}
                onChange={(e) => setField('address', e.target.value)}
              />
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Google Maps Link</label>
                <input
                  type="url"
                  className="field__control"
                  value={form.mapsUrl || ''}
                  onChange={(e) => setField('mapsUrl', e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label">Service Regions</label>
                <input
                  className="field__control"
                  value={form.serviceAreas || ''}
                  onChange={(e) => setField('serviceAreas', e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="admin-panel">
            <h2 className="heading-md">Social Media &amp; Official Links</h2>
            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Instagram URL</label>
                <input
                  type="url"
                  className="field__control"
                  value={form.instagram || ''}
                  onChange={(e) => setField('instagram', e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label">YouTube URL</label>
                <input
                  type="url"
                  className="field__control"
                  value={form.youtube || ''}
                  onChange={(e) => setField('youtube', e.target.value)}
                />
              </div>
            </div>
            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Facebook URL</label>
                <input
                  type="url"
                  className="field__control"
                  value={form.facebook || ''}
                  onChange={(e) => setField('facebook', e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label">Official Reference URL</label>
                <input
                  type="url"
                  className="field__control"
                  value={form.referenceWebsite || ''}
                  onChange={(e) => setField('referenceWebsite', e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="admin-panel">
            <h2 className="heading-md">Contact Page Headings &amp; Description</h2>
            <div className="form-row-two">
              <div className="field">
                <label className="field__label">Hero Title</label>
                <input
                  className="field__control"
                  value={form.heroTitle || ''}
                  onChange={(e) => setField('heroTitle', e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label">Italic Accent</label>
                <input
                  className="field__control"
                  value={form.heroItalic || ''}
                  onChange={(e) => setField('heroItalic', e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label className="field__label">Contact Page Lead Description</label>
              <textarea
                className="field__control field__textarea"
                style={{ minHeight: '84px' }}
                value={form.heroDescription || ''}
                onChange={(e) => setField('heroDescription', e.target.value)}
              />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
