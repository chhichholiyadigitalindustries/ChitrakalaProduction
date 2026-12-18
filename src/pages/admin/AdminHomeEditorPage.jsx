import { useCallback, useEffect, useState } from 'react';
import {
  loadAdminCmsState,
  savePageSections,
} from '../../services/admin/adminCmsService.js';
import { toggleAlbumFeaturedStatus } from '../../services/admin/adminContentService.js';
import { STORAGE_BUCKETS } from '../../services/storageService.js';
import CmsImageField from '../../components/admin/CmsImageField.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminHomeEditorPage() {
  const { pushToast } = useToast();
  const [configured, setConfigured] = useState(true);
  const [cmsTablesReady, setCmsTablesReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sections, setSections] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [saving, setSaving] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await loadAdminCmsState();
    setConfigured(res.configured);
    setCmsTablesReady(res.cmsTablesReady);
    setError(res.error);
    setSections(res.homeSections || []);
    setAlbums(res.albums || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateSectionField = (sectionKey, field, value) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.sectionKey === sectionKey
          ? { ...sec, content: { ...sec.content, [field]: value } }
          : sec
      )
    );
  };

  const toggleSectionVisible = (sectionKey) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.sectionKey === sectionKey ? { ...sec, visible: !sec.visible } : sec
      )
    );
  };

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((s, idx) => ({ ...s, order: idx }));
    });
  };

  const handleSave = async (publish) => {
    setSaving(publish ? 'publish' : 'draft');
    const res = await savePageSections({
      pageKey: 'home',
      sections,
      publish,
    });
    setSaving(null);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: publish ? 'Published to Website' : 'Draft Saved',
      message: publish
        ? 'Homepage changes are now live for visitors.'
        : 'Homepage draft saved securely. Use Preview to inspect before publishing.',
    });
    loadData();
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
    loadData();
  };

  const openPreview = () => {
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
    window.open(`${base}/?cms_preview=1`, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <PageMeta
        title="Home Page Editor | Admin"
        description="Edit homepage hero, sections, order, visibility, featured albums, and CTAs."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">CMS · Chapter 0</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Home Page Editor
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
            {saving === 'draft' ? 'Saving Draft…' : 'Save Draft'}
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

      {!configured && (
        <div className="form-status" role="status">
          <p className="body-copy">
            Connect Supabase in <code>.env.local</code> to save and publish homepage changes.
          </p>
        </div>
      )}

      {configured && !cmsTablesReady && (
        <div className="form-status" role="status">
          <p className="body-copy">
            Run <code>supabase/CMS_FULL_SYSTEM_SETUP.sql</code> in Supabase SQL Editor for full{' '}
            <code>website_pages</code> &amp; <code>website_sections</code> storage. Saving currently uses{' '}
            <code>website_settings</code> compatibility fallback.
          </p>
        </div>
      )}

      {error && (
        <div className="form-status" role="alert">
          <p className="body-copy">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '320px' }} />
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {sections.map((sec, idx) => {
            const c = sec.content || {};
            return (
              <section key={sec.sectionKey} className="admin-panel">
                <div className="admin-panel__head">
                  <div>
                    <span className="album-meta-item__label">
                      Order {String(idx + 1).padStart(2, '0')} · {sec.sectionKey}
                    </span>
                    <h2 className="heading-md" style={{ marginTop: '0.25rem' }}>
                      {sec.sectionLabel}
                    </h2>
                  </div>

                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="admin-btn-sm"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                    >
                      ↑ Up
                    </button>
                    <button
                      type="button"
                      className="admin-btn-sm"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                    >
                      ↓ Down
                    </button>
                    <button
                      type="button"
                      className="admin-btn-sm"
                      onClick={() => toggleSectionVisible(sec.sectionKey)}
                    >
                      {sec.visible ? 'Visible ✓' : 'Hidden'}
                    </button>
                  </div>
                </div>

                {sec.sectionKey === 'hero' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Eyebrow Brand Label</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'eyebrow', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Subtitle / Tagline</label>
                        <input
                          className="field__control"
                          value={c.tagline || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'tagline', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Main Heading Line 1</label>
                        <input
                          className="field__control"
                          value={c.titleLine1 || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'titleLine1', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Heading Italic Accent</label>
                        <input
                          className="field__control"
                          value={c.titleItalic || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'titleItalic', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label className="field__label">Supporting Introduction</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '84px' }}
                        value={c.lead || ''}
                        onChange={(e) =>
                          updateSectionField('hero', 'lead', e.target.value)
                        }
                      />
                    </div>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Primary Button Text</label>
                        <input
                          className="field__control"
                          value={c.primaryCtaLabel || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'primaryCtaLabel', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Primary Button Link</label>
                        <input
                          className="field__control"
                          value={c.primaryCtaLink || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'primaryCtaLink', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Secondary Button Text</label>
                        <input
                          className="field__control"
                          value={c.secondaryCtaLabel || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'secondaryCtaLabel', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Secondary Button Link</label>
                        <input
                          className="field__control"
                          value={c.secondaryCtaLink || ''}
                          onChange={(e) =>
                            updateSectionField('hero', 'secondaryCtaLink', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <CmsImageField
                      id="home-hero-img"
                      label="Hero Background Photograph"
                      value={c.imageUrl}
                      onChange={(val) => updateSectionField('hero', 'imageUrl', val)}
                      defaultValue="/studio-media/full/5d3a1630.webp"
                      bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                      folder="home-hero"
                    />
                  </div>
                )}

                {sec.sectionKey === 'intro_diptych' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Section Eyebrow</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateSectionField('intro_diptych', 'eyebrow', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Heading &amp; Italic Word</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            className="field__control"
                            value={c.title || ''}
                            onChange={(e) =>
                              updateSectionField('intro_diptych', 'title', e.target.value)
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateSectionField('intro_diptych', 'italicWord', e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>
                    <div className="field">
                      <label className="field__label">Lead Paragraph</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '80px' }}
                        value={c.lead || ''}
                        onChange={(e) =>
                          updateSectionField('intro_diptych', 'lead', e.target.value)
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field__label">Supporting Paragraph</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '72px' }}
                        value={c.body || ''}
                        onChange={(e) =>
                          updateSectionField('intro_diptych', 'body', e.target.value)
                        }
                      />
                    </div>
                    <div className="form-row-two">
                      <CmsImageField
                        id="intro-img-1"
                        label="Diptych Image 1"
                        value={c.image1Url}
                        onChange={(val) =>
                          updateSectionField('intro_diptych', 'image1Url', val)
                        }
                        defaultValue="/studio-media/thumb/5d3a1620.webp"
                        bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                        folder="home-intro"
                      />
                      <CmsImageField
                        id="intro-img-2"
                        label="Diptych Image 2"
                        value={c.image2Url}
                        onChange={(val) =>
                          updateSectionField('intro_diptych', 'image2Url', val)
                        }
                        defaultValue="/studio-media/thumb/cps-2422.webp"
                        bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                        folder="home-intro"
                      />
                    </div>
                  </div>
                )}

                {sec.sectionKey === 'featured_portfolio' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Eyebrow</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateSectionField('featured_portfolio', 'eyebrow', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Heading &amp; Italic Word</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            className="field__control"
                            value={c.title || ''}
                            onChange={(e) =>
                              updateSectionField('featured_portfolio', 'title', e.target.value)
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateSectionField('featured_portfolio', 'italicWord', e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">CTA Label</label>
                        <input
                          className="field__control"
                          value={c.ctaLabel || ''}
                          onChange={(e) =>
                            updateSectionField('featured_portfolio', 'ctaLabel', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">CTA Link</label>
                        <input
                          className="field__control"
                          value={c.ctaLink || ''}
                          onChange={(e) =>
                            updateSectionField('featured_portfolio', 'ctaLink', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}

                {sec.sectionKey === 'philosophy' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="field">
                      <label className="field__label">Philosophy Quote</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '80px' }}
                        value={c.quote || ''}
                        onChange={(e) =>
                          updateSectionField('philosophy', 'quote', e.target.value)
                        }
                      />
                    </div>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Note 1 Title</label>
                        <input
                          className="field__control"
                          value={c.note1Title || ''}
                          onChange={(e) =>
                            updateSectionField('philosophy', 'note1Title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Note 2 Title</label>
                        <input
                          className="field__control"
                          value={c.note2Title || ''}
                          onChange={(e) =>
                            updateSectionField('philosophy', 'note2Title', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <CmsImageField
                      id="phil-img"
                      label="Philosophy Portrait Image"
                      value={c.imageUrl}
                      onChange={(val) => updateSectionField('philosophy', 'imageUrl', val)}
                      defaultValue="/studio-media/thumb/5d3a1654.webp"
                      bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                      folder="home-philosophy"
                    />
                  </div>
                )}

                {sec.sectionKey === 'featured_film' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Heading &amp; Italic Word</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            className="field__control"
                            value={c.title || ''}
                            onChange={(e) =>
                              updateSectionField('featured_film', 'title', e.target.value)
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateSectionField('featured_film', 'italicWord', e.target.value)
                            }
                          />
                        </div>
                      </div>
                      <div className="field">
                        <label className="field__label">CTA Label</label>
                        <input
                          className="field__control"
                          value={c.ctaLabel || ''}
                          onChange={(e) =>
                            updateSectionField('featured_film', 'ctaLabel', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label className="field__label">Film Section Description</label>
                      <input
                        className="field__control"
                        value={c.description || ''}
                        onChange={(e) =>
                          updateSectionField('featured_film', 'description', e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}

                {sec.sectionKey === 'studio_services' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Studio Heading</label>
                        <input
                          className="field__control"
                          value={c.title || ''}
                          onChange={(e) =>
                            updateSectionField('studio_services', 'title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Italic City Accent</label>
                        <input
                          className="field__control"
                          value={c.italicWord || ''}
                          onChange={(e) =>
                            updateSectionField('studio_services', 'italicWord', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label className="field__label">Studio Description</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '80px' }}
                        value={c.lead || ''}
                        onChange={(e) =>
                          updateSectionField('studio_services', 'lead', e.target.value)
                        }
                      />
                    </div>
                    <CmsImageField
                      id="studio-home-img"
                      label="Studio Feature Photograph"
                      value={c.imageUrl}
                      onChange={(val) =>
                        updateSectionField('studio_services', 'imageUrl', val)
                      }
                      defaultValue="/studio-media/thumb/cps-2432.webp"
                      bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                      folder="home-studio"
                    />
                  </div>
                )}

                {sec.sectionKey === 'booking_cta' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">CTA Heading</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            className="field__control"
                            value={c.title || ''}
                            onChange={(e) =>
                              updateSectionField('booking_cta', 'title', e.target.value)
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateSectionField('booking_cta', 'italicWord', e.target.value)
                            }
                          />
                        </div>
                      </div>
                      <div className="field">
                        <label className="field__label">Primary Button Label</label>
                        <input
                          className="field__control"
                          value={c.primaryCtaLabel || ''}
                          onChange={(e) =>
                            updateSectionField('booking_cta', 'primaryCtaLabel', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label className="field__label">Invitation Text</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '72px' }}
                        value={c.lead || ''}
                        onChange={(e) =>
                          updateSectionField('booking_cta', 'lead', e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}
              </section>
            );
          })}

          {/* Select Featured Wedding Albums */}
          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2 className="heading-md">Featured Wedding Albums on Homepage</h2>
            </div>
            {albums.length === 0 ? (
              <p className="body-copy">
                No albums created yet. Create and publish albums in Wedding Albums first.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.65rem' }}>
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
                      {alb.is_featured ? 'Featured on Home ✓' : 'Set Featured'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
