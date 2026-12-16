import { useCallback, useEffect, useState } from 'react';
import {
  deleteAdminService,
  loadWebsiteContentBundle,
  saveAdminService,
  toggleAlbumFeaturedStatus,
  upsertWebsiteSetting,
} from '../../services/admin/adminContentService.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminContentPage() {
  const { pushToast } = useToast();
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [heroForm, setHeroForm] = useState({
    headline: '',
    tagline: '',
    intro: '',
    image_url: '',
  });
  const [aboutForm, setAboutForm] = useState({
    heading: '',
    philosophy: '',
    storytelling_note: '',
  });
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

  const [albums, setAlbums] = useState([]);
  const [services, setServices] = useState([]);
  const [serviceModal, setServiceModal] = useState(null);
  const [deleteSvcTarget, setDeleteSvcTarget] = useState(null);
  const [savingKey, setSavingKey] = useState(null);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await loadWebsiteContentBundle();
    setConfigured(res.configured);
    setError(res.error);
    setAlbums(res.featuredAlbums || []);
    setServices(res.services || []);

    const s = res.settings || {};
    setHeroForm({
      headline: s.hero_media?.headline || '',
      tagline: s.studio_tagline?.text || '',
      intro: s.hero_media?.intro || '',
      image_url: s.hero_media?.image_url || '',
    });
    setAboutForm({
      heading: s.about_content?.heading || '',
      philosophy: s.about_content?.philosophy || '',
      storytelling_note: s.about_content?.storytelling_note || '',
    });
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
    setLoading(false);
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const handleSaveSetting = async (key, value, label) => {
    setSavingKey(key);
    const res = await upsertWebsiteSetting(key, value);
    setSavingKey(null);
    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({ title: 'Saved', message: `${label} updated in Supabase.` });
  };

  const handleSaveHeroBundle = async (e) => {
    e.preventDefault();
    setSavingKey('hero');
    const [r1, r2] = await Promise.all([
      upsertWebsiteSetting('hero_media', {
        headline: heroForm.headline,
        intro: heroForm.intro,
        image_url: heroForm.image_url,
      }),
      upsertWebsiteSetting('studio_tagline', { text: heroForm.tagline }),
    ]);
    setSavingKey(null);

    if (!r1.ok || !r2.ok) {
      pushToast({
        title: 'Save Failed',
        message: r1.error || r2.error,
        type: 'error',
      });
      return;
    }
    pushToast({ title: 'Hero Saved', message: 'Homepage hero content updated.' });
  };

  const handleToggleFeaturedAlbum = async (album) => {
    const res = await toggleAlbumFeaturedStatus(album.id, !album.is_featured);
    if (!res.ok) {
      pushToast({ title: 'Error', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: !album.is_featured ? 'Featured on Homepage' : 'Unfeatured',
      message: album.title,
    });
    loadContent();
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!serviceModal) return;
    setSavingKey('service');
    const res = await saveAdminService(serviceModal);
    setSavingKey(null);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: serviceModal.id ? 'Service Updated' : 'Service Added',
      message: res.data.title,
    });
    setServiceModal(null);
    loadContent();
  };

  const handleDeleteService = async () => {
    if (!deleteSvcTarget) return;
    const res = await deleteAdminService(deleteSvcTarget.id);
    if (!res.ok) {
      pushToast({ title: 'Delete Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({ title: 'Service Removed', message: deleteSvcTarget.title });
    setDeleteSvcTarget(null);
    loadContent();
  };

  return (
    <>
      <PageMeta
        title="Website Content | Admin"
        description="Manage homepage hero, featured albums, about copy, services, contact, and social links."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">CMS Settings</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Website Content
          </h1>
        </div>
      </div>

      {!configured && (
        <div className="form-status" role="status">
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            Connect Supabase in <code>.env.local</code> to edit{' '}
            <code>website_settings</code> and <code>services</code>.
          </p>
        </div>
      )}

      {error && (
        <div className="form-status" role="alert">
          <p className="body-copy">{error}</p>
          <button type="button" className="btn" onClick={loadContent}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '260px' }} />
      ) : (
        <div style={{ display: 'grid', gap: '1.75rem' }}>
          {/* 1. Homepage Hero */}
          <form className="admin-panel" onSubmit={handleSaveHeroBundle}>
            <div className="admin-panel__head">
              <h2 className="heading-md">Homepage Hero Content</h2>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={savingKey === 'hero'}
              >
                {savingKey === 'hero' ? 'Saving…' : 'Save Hero'}
              </button>
            </div>
            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="hero-headline">
                  Hero Headline
                </label>
                <input
                  id="hero-headline"
                  className="field__control"
                  value={heroForm.headline}
                  onChange={(e) =>
                    setHeroForm((p) => ({ ...p, headline: e.target.value }))
                  }
                  placeholder="We capture what words cannot express."
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="hero-tagline">
                  Studio Tagline
                </label>
                <input
                  id="hero-tagline"
                  className="field__control"
                  value={heroForm.tagline}
                  onChange={(e) =>
                    setHeroForm((p) => ({ ...p, tagline: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="hero-img">
                  Hero Image URL
                </label>
                <input
                  id="hero-img"
                  type="url"
                  className="field__control"
                  value={heroForm.image_url}
                  onChange={(e) =>
                    setHeroForm((p) => ({ ...p, image_url: e.target.value }))
                  }
                  placeholder="https://..."
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="hero-intro">
                  Hero Introduction
                </label>
                <input
                  id="hero-intro"
                  className="field__control"
                  value={heroForm.intro}
                  onChange={(e) =>
                    setHeroForm((p) => ({ ...p, intro: e.target.value }))
                  }
                />
              </div>
            </div>
          </form>

          {/* 2. Homepage Featured Albums */}
          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2 className="heading-md">Homepage Featured Albums</h2>
            </div>
            {albums.length === 0 ? (
              <p className="body-copy">
                No albums created yet. Add albums in Wedding Albums to feature
                them here.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {albums.map((alb) => (
                  <div
                    key={alb.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '1rem',
                      paddingBottom: '0.65rem',
                      borderBottom: '1px solid var(--border-dark)',
                    }}
                  >
                    <div>
                      <strong>{alb.title}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                        {alb.category} · {alb.is_published ? 'Published' : 'Draft'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="admin-btn-sm"
                      onClick={() => handleToggleFeaturedAlbum(alb)}
                    >
                      {alb.is_featured ? 'Featured ✓' : 'Set Featured'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. About Page Text */}
          <form
            className="admin-panel"
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveSetting('about_content', aboutForm, 'About Page Text');
            }}
          >
            <div className="admin-panel__head">
              <h2 className="heading-md">About Page Text</h2>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={savingKey === 'about_content'}
              >
                {savingKey === 'about_content' ? 'Saving…' : 'Save About Text'}
              </button>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="about-heading">
                Studio Vision Heading
              </label>
              <input
                id="about-heading"
                className="field__control"
                value={aboutForm.heading}
                onChange={(e) =>
                  setAboutForm((p) => ({ ...p, heading: e.target.value }))
                }
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="about-phil">
                Photography Philosophy
              </label>
              <textarea
                id="about-phil"
                className="field__control field__textarea"
                value={aboutForm.philosophy}
                onChange={(e) =>
                  setAboutForm((p) => ({ ...p, philosophy: e.target.value }))
                }
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="about-story">
                Wedding Storytelling Note
              </label>
              <textarea
                id="about-story"
                className="field__control field__textarea"
                value={aboutForm.storytelling_note}
                onChange={(e) =>
                  setAboutForm((p) => ({
                    ...p,
                    storytelling_note: e.target.value,
                  }))
                }
              />
            </div>
          </form>

          {/* 4. Services */}
          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2 className="heading-md">Studio Services</h2>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  setServiceModal({
                    title: '',
                    description: '',
                    image_url: '',
                    is_active: true,
                    display_order: services.length + 1,
                  })
                }
              >
                + Add Service
              </button>
            </div>

            {services.length === 0 ? (
              <p className="body-copy">
                No rows in <code>services</code> table yet. Add services or run{' '}
                <code>supabase/seed_services.sql</code>.
              </p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Service Title</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((svc) => (
                      <tr key={svc.id}>
                        <td>{svc.display_order}</td>
                        <td>
                          <strong style={{ color: 'var(--text-ivory)' }}>
                            {svc.title}
                          </strong>
                        </td>
                        <td>
                          <span
                            className={`admin-badge ${
                              svc.is_active ? 'admin-badge--published' : ''
                            }`}
                          >
                            {svc.is_active ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-btn-sm"
                              onClick={() => setServiceModal(svc)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="admin-btn-sm admin-btn-sm--danger"
                              onClick={() => setDeleteSvcTarget(svc)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 5. Contact Information & Social Links */}
          <div className="admin-panels-two">
            <form
              className="admin-panel"
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveSetting(
                  'public_contact',
                  contactForm,
                  'Contact Information'
                );
              }}
            >
              <div className="admin-panel__head">
                <h2 className="heading-md">Contact Information</h2>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={savingKey === 'public_contact'}
                >
                  {savingKey === 'public_contact' ? 'Saving…' : 'Save Contact'}
                </button>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="cnt-phone">
                  Phone Number
                </label>
                <input
                  id="cnt-phone"
                  className="field__control"
                  value={contactForm.phone}
                  onChange={(e) =>
                    setContactForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder="+91 9812362098"
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="cnt-wa">
                  WhatsApp Number
                </label>
                <input
                  id="cnt-wa"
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
                <label className="field__label" htmlFor="cnt-addr">
                  Studio Address
                </label>
                <input
                  id="cnt-addr"
                  className="field__control"
                  value={contactForm.address}
                  onChange={(e) =>
                    setContactForm((p) => ({ ...p, address: e.target.value }))
                  }
                />
              </div>
            </form>

            <form
              className="admin-panel"
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveSetting('social_links', socialForm, 'Social Links');
              }}
            >
              <div className="admin-panel__head">
                <h2 className="heading-md">Social Links</h2>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={savingKey === 'social_links'}
                >
                  {savingKey === 'social_links' ? 'Saving…' : 'Save Socials'}
                </button>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="soc-ig">
                  Instagram URL
                </label>
                <input
                  id="soc-ig"
                  type="url"
                  className="field__control"
                  value={socialForm.instagram}
                  onChange={(e) =>
                    setSocialForm((p) => ({ ...p, instagram: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="soc-yt">
                  YouTube URL
                </label>
                <input
                  id="soc-yt"
                  type="url"
                  className="field__control"
                  value={socialForm.youtube}
                  onChange={(e) =>
                    setSocialForm((p) => ({ ...p, youtube: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="soc-ref">
                  Official Reference URL
                </label>
                <input
                  id="soc-ref"
                  type="url"
                  className="field__control"
                  value={socialForm.reference_website}
                  onChange={(e) =>
                    setSocialForm((p) => ({
                      ...p,
                      reference_website: e.target.value,
                    }))
                  }
                />
              </div>
            </form>
          </div>
        </div>
      )}

      {serviceModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <h2 className="heading-md">
                {serviceModal.id ? 'Edit Service' : 'Add Service'}
              </h2>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setServiceModal(null)}
              >
                Close
              </button>
            </div>
            <form
              onSubmit={handleSaveService}
              style={{ display: 'grid', gap: '1rem' }}
            >
              <div className="field">
                <label className="field__label" htmlFor="svc-title">
                  Title *
                </label>
                <input
                  id="svc-title"
                  className="field__control"
                  value={serviceModal.title}
                  onChange={(e) =>
                    setServiceModal((p) => ({ ...p, title: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="svc-desc">
                  Description
                </label>
                <textarea
                  id="svc-desc"
                  className="field__control field__textarea"
                  value={serviceModal.description || ''}
                  onChange={(e) =>
                    setServiceModal((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="form-row-two">
                <div className="field">
                  <label className="field__label" htmlFor="svc-order">
                    Display Order
                  </label>
                  <input
                    id="svc-order"
                    type="number"
                    className="field__control"
                    value={serviceModal.display_order ?? 0}
                    onChange={(e) =>
                      setServiceModal((p) => ({
                        ...p,
                        display_order: e.target.value,
                      }))
                    }
                  />
                </div>
                <label className="admin-checkbox" style={{ alignSelf: 'end', paddingBottom: '0.6rem' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(serviceModal.is_active)}
                    onChange={(e) =>
                      setServiceModal((p) => ({
                        ...p,
                        is_active: e.target.checked,
                      }))
                    }
                  />
                  <span>Active on Website</span>
                </label>
              </div>
              <div className="admin-auth-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setServiceModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={savingKey === 'service'}
                >
                  {savingKey === 'service' ? 'Saving…' : 'Save Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteSvcTarget)}
        title="Delete Service"
        message={`Delete service "${deleteSvcTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDeleteService}
        onCancel={() => setDeleteSvcTarget(null)}
      />
    </>
  );
}
