import { useCallback, useEffect, useState } from 'react';
import {
  loadAdminCmsState,
  savePageSections,
} from '../../services/admin/adminCmsService.js';
import { STORAGE_BUCKETS } from '../../services/storageService.js';
import CmsImageField from '../../components/admin/CmsImageField.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminDirectorEditorPage() {
  const { pushToast } = useToast();
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState([]);
  const [saving, setSaving] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await loadAdminCmsState();
    setConfigured(res.configured);
    setSections(res.directorSections || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateField = (sectionKey, field, value) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.sectionKey === sectionKey
          ? { ...sec, content: { ...sec.content, [field]: value } }
          : sec
      )
    );
  };

  const toggleVisible = (sectionKey) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.sectionKey === sectionKey ? { ...sec, visible: !sec.visible } : sec
      )
    );
  };

  const handleSave = async (publish) => {
    setSaving(publish ? 'publish' : 'draft');
    const res = await savePageSections({
      pageKey: 'director',
      sections,
      publish,
    });
    setSaving(null);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: publish ? 'Director Profile Published' : 'Director Draft Saved',
      message: publish
        ? 'Your Director Profile updates are live.'
        : 'Saved as draft. Preview before publishing.',
    });
    loadData();
  };

  const openPreview = () => {
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
    window.open(
      `${base}/director?cms_preview=1`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <>
      <PageMeta
        title="Director Profile Editor | Admin"
        description="Manage director portrait, biography, photography education, achievement, and verified certificate gallery."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">CMS · Studio Director</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Director Profile Editor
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
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            Connect Supabase in <code>.env.local</code> to edit and publish Director CMS fields.
          </p>
        </div>
      )}

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '320px' }} />
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {sections.map((sec) => {
            const c = sec.content || {};
            return (
              <section key={sec.sectionKey} className="admin-panel">
                <div className="admin-panel__head">
                  <h2 className="heading-md">{sec.sectionLabel}</h2>
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => toggleVisible(sec.sectionKey)}
                  >
                    {sec.visible ? 'Visible ✓' : 'Hidden'}
                  </button>
                </div>

                {sec.sectionKey === 'director_intro' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Eyebrow</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateField('director_intro', 'eyebrow', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Page Title &amp; Italic Word</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            className="field__control"
                            value={c.title || ''}
                            onChange={(e) =>
                              updateField('director_intro', 'title', e.target.value)
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateField(
                                'director_intro',
                                'italicWord',
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="field">
                      <label className="field__label">Page Subtitle</label>
                      <input
                        className="field__control"
                        value={c.subtitle || ''}
                        onChange={(e) =>
                          updateField('director_intro', 'subtitle', e.target.value)
                        }
                      />
                    </div>

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Director Name</label>
                        <input
                          className="field__control"
                          value={c.directorName || ''}
                          onChange={(e) =>
                            updateField(
                              'director_intro',
                              'directorName',
                              e.target.value
                            )
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Role Label</label>
                        <input
                          className="field__control"
                          value={c.directorRole || ''}
                          onChange={(e) =>
                            updateField(
                              'director_intro',
                              'directorRole',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <CmsImageField
                      id="director-portrait-url"
                      label="Director Portrait Photograph"
                      value={c.portraitUrl || ''}
                      bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                      folder="cms-director"
                      defaultValue="/studio-media/thumb/sanjay-director.webp"
                      onChange={(val) =>
                        updateField('director_intro', 'portraitUrl', val)
                      }
                    />

                    <div className="field">
                      <label className="field__label">Portrait Alt Text</label>
                      <input
                        className="field__control"
                        value={c.portraitAlt || ''}
                        onChange={(e) =>
                          updateField('director_intro', 'portraitAlt', e.target.value)
                        }
                      />
                    </div>

                    {['bio1', 'bio2', 'bio3', 'bio4', 'bio5'].map((bioKey, i) => (
                      <div className="field" key={bioKey}>
                        <label className="field__label">
                          Biography Paragraph {i + 1}
                        </label>
                        <textarea
                          className="field__control field__textarea"
                          value={c[bioKey] || ''}
                          onChange={(e) =>
                            updateField('director_intro', bioKey, e.target.value)
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}

                {sec.sectionKey === 'director_education' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Section Eyebrow</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateField(
                              'director_education',
                              'eyebrow',
                              e.target.value
                            )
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
                              updateField('director_education', 'title', e.target.value)
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateField(
                                'director_education',
                                'italicWord',
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Institution</label>
                        <input
                          className="field__control"
                          value={c.institution || ''}
                          onChange={(e) =>
                            updateField(
                              'director_education',
                              'institution',
                              e.target.value
                            )
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Duration</label>
                        <input
                          className="field__control"
                          value={c.duration || ''}
                          onChange={(e) =>
                            updateField(
                              'director_education',
                              'duration',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label className="field__label">Qualification</label>
                      <input
                        className="field__control"
                        value={c.qualification || ''}
                        onChange={(e) =>
                          updateField(
                            'director_education',
                            'qualification',
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="field">
                      <label className="field__label">Education Note</label>
                      <textarea
                        className="field__control field__textarea"
                        value={c.note || ''}
                        onChange={(e) =>
                          updateField('director_education', 'note', e.target.value)
                        }
                      />
                    </div>

                    <CmsImageField
                      id="director-diploma-url"
                      label="PG Diploma Certificate Image"
                      value={c.certificateUrl || ''}
                      bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                      folder="cms-director"
                      defaultValue="/studio-media/thumb/sanjay-aaft-diploma.webp"
                      onChange={(val) =>
                        updateField('director_education', 'certificateUrl', val)
                      }
                    />

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Certificate Title</label>
                        <input
                          className="field__control"
                          value={c.certificateTitle || ''}
                          onChange={(e) =>
                            updateField(
                              'director_education',
                              'certificateTitle',
                              e.target.value
                            )
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Certificate Meta</label>
                        <input
                          className="field__control"
                          value={c.certificateMeta || ''}
                          onChange={(e) =>
                            updateField(
                              'director_education',
                              'certificateMeta',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label className="field__label">Certificate Caption</label>
                      <input
                        className="field__control"
                        value={c.certificateCaption || ''}
                        onChange={(e) =>
                          updateField(
                            'director_education',
                            'certificateCaption',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                )}

                {sec.sectionKey === 'director_achievement' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Section Eyebrow</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateField(
                              'director_achievement',
                              'eyebrow',
                              e.target.value
                            )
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
                              updateField(
                                'director_achievement',
                                'title',
                                e.target.value
                              )
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateField(
                                'director_achievement',
                                'italicWord',
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Achievement Title</label>
                        <input
                          className="field__control"
                          value={c.achievement || ''}
                          onChange={(e) =>
                            updateField(
                              'director_achievement',
                              'achievement',
                              e.target.value
                            )
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Institution</label>
                        <input
                          className="field__control"
                          value={c.institution || ''}
                          onChange={(e) =>
                            updateField(
                              'director_achievement',
                              'institution',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Session</label>
                        <input
                          className="field__control"
                          value={c.session || ''}
                          onChange={(e) =>
                            updateField(
                              'director_achievement',
                              'session',
                              e.target.value
                            )
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Award Date</label>
                        <input
                          className="field__control"
                          value={c.date || ''}
                          onChange={(e) =>
                            updateField('director_achievement', 'date', e.target.value)
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label className="field__label">Achievement Note</label>
                      <textarea
                        className="field__control field__textarea"
                        value={c.note || ''}
                        onChange={(e) =>
                          updateField('director_achievement', 'note', e.target.value)
                        }
                      />
                    </div>

                    <CmsImageField
                      id="director-award-url"
                      label="Award / Appreciation Letter Image"
                      value={c.certificateUrl || ''}
                      bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                      folder="cms-director"
                      defaultValue="/studio-media/thumb/sanjay-aaft-award.webp"
                      onChange={(val) =>
                        updateField('director_achievement', 'certificateUrl', val)
                      }
                    />

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Document Title</label>
                        <input
                          className="field__control"
                          value={c.certificateTitle || ''}
                          onChange={(e) =>
                            updateField(
                              'director_achievement',
                              'certificateTitle',
                              e.target.value
                            )
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Document Meta</label>
                        <input
                          className="field__control"
                          value={c.certificateMeta || ''}
                          onChange={(e) =>
                            updateField(
                              'director_achievement',
                              'certificateMeta',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label className="field__label">Document Caption</label>
                      <input
                        className="field__control"
                        value={c.certificateCaption || ''}
                        onChange={(e) =>
                          updateField(
                            'director_achievement',
                            'certificateCaption',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                )}

                {sec.sectionKey === 'director_certificates' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Section Eyebrow</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateField(
                              'director_certificates',
                              'eyebrow',
                              e.target.value
                            )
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
                              updateField(
                                'director_certificates',
                                'title',
                                e.target.value
                              )
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateField(
                                'director_certificates',
                                'italicWord',
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="field">
                      <label className="field__label">Gallery Description</label>
                      <textarea
                        className="field__control field__textarea"
                        value={c.description || ''}
                        onChange={(e) =>
                          updateField(
                            'director_certificates',
                            'description',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
