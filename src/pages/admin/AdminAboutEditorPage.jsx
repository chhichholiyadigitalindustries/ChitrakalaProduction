import { useCallback, useEffect, useState } from 'react';
import {
  loadAdminCmsState,
  savePageSections,
} from '../../services/admin/adminCmsService.js';
import CmsImageField from '../../components/admin/CmsImageField.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminAboutEditorPage() {
  const { pushToast } = useToast();
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState([]);
  const [saving, setSaving] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await loadAdminCmsState();
    setConfigured(res.configured);
    setSections(res.aboutSections || []);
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
      pageKey: 'about',
      sections,
      publish,
    });
    setSaving(null);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: publish ? 'About Page Published' : 'About Draft Saved',
      message: publish
        ? 'Your About page updates are live.'
        : 'Saved as draft. Preview before publishing.',
    });
    loadData();
  };

  const openPreview = () => {
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
    window.open(`${base}/about?cms_preview=1`, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <PageMeta
        title="About Page Editor | Admin"
        description="Edit studio introduction, artistic vision, photographs, and visible sections."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">CMS · The Studio</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            About Page Editor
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
                    {sec.visible ? 'Visible ✓' : 'Disabled'}
                  </button>
                </div>

                {sec.sectionKey === 'about_hero' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Eyebrow</label>
                        <input
                          className="field__control"
                          value={c.eyebrow || ''}
                          onChange={(e) =>
                            updateField('about_hero', 'eyebrow', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Heading &amp; Italic Accent</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            className="field__control"
                            value={c.title || ''}
                            onChange={(e) =>
                              updateField('about_hero', 'title', e.target.value)
                            }
                          />
                          <input
                            className="field__control"
                            value={c.italicWord || ''}
                            onChange={(e) =>
                              updateField('about_hero', 'italicWord', e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>
                    <div className="field">
                      <label className="field__label">Introduction Paragraph</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '84px' }}
                        value={c.description || ''}
                        onChange={(e) =>
                          updateField('about_hero', 'description', e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}

                {sec.sectionKey === 'about_vision' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="field">
                      <label className="field__label">Vision Heading</label>
                      <input
                        className="field__control"
                        value={c.title || ''}
                        onChange={(e) =>
                          updateField('about_vision', 'title', e.target.value)
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field__label">Paragraph 1</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '84px' }}
                        value={c.body1 || ''}
                        onChange={(e) =>
                          updateField('about_vision', 'body1', e.target.value)
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field__label">Paragraph 2</label>
                      <textarea
                        className="field__control field__textarea"
                        style={{ minHeight: '84px' }}
                        value={c.body2 || ''}
                        onChange={(e) =>
                          updateField('about_vision', 'body2', e.target.value)
                        }
                      />
                    </div>
                    <CmsImageField
                      id="about-vision-img"
                      label="Studio Vision Photograph"
                      value={c.imageUrl}
                      onChange={(val) => updateField('about_vision', 'imageUrl', val)}
                      defaultValue="/studio-media/thumb/dsc-2094.webp"
                      folder="about-studio"
                    />
                  </div>
                )}

                {sec.sectionKey === 'about_storytelling' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Section Heading</label>
                        <input
                          className="field__control"
                          value={c.title || ''}
                          onChange={(e) =>
                            updateField('about_storytelling', 'title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Italic Word</label>
                        <input
                          className="field__control"
                          value={c.italicWord || ''}
                          onChange={(e) =>
                            updateField('about_storytelling', 'italicWord', e.target.value)
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Pillar 01 Title</label>
                        <input
                          className="field__control"
                          value={c.pillar1Title || ''}
                          onChange={(e) =>
                            updateField('about_storytelling', 'pillar1Title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Pillar 01 Description</label>
                        <input
                          className="field__control"
                          value={c.pillar1Description || ''}
                          onChange={(e) =>
                            updateField(
                              'about_storytelling',
                              'pillar1Description',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Pillar 02 Title</label>
                        <input
                          className="field__control"
                          value={c.pillar2Title || ''}
                          onChange={(e) =>
                            updateField('about_storytelling', 'pillar2Title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Pillar 02 Description</label>
                        <input
                          className="field__control"
                          value={c.pillar2Description || ''}
                          onChange={(e) =>
                            updateField(
                              'about_storytelling',
                              'pillar2Description',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Pillar 03 Title</label>
                        <input
                          className="field__control"
                          value={c.pillar3Title || ''}
                          onChange={(e) =>
                            updateField('about_storytelling', 'pillar3Title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Pillar 03 Description</label>
                        <input
                          className="field__control"
                          value={c.pillar3Description || ''}
                          onChange={(e) =>
                            updateField(
                              'about_storytelling',
                              'pillar3Description',
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-two">
                      <CmsImageField
                        id="about-gal-1"
                        label="Editorial Study 1"
                        value={c.gallery1Url}
                        onChange={(val) =>
                          updateField('about_storytelling', 'gallery1Url', val)
                        }
                        defaultValue="/studio-media/thumb/9i1a1098-1.webp"
                        folder="about-gallery"
                      />
                      <CmsImageField
                        id="about-gal-2"
                        label="Editorial Study 2"
                        value={c.gallery2Url}
                        onChange={(val) =>
                          updateField('about_storytelling', 'gallery2Url', val)
                        }
                        defaultValue="/studio-media/thumb/9i1a1197.webp"
                        folder="about-gallery"
                      />
                    </div>
                  </div>
                )}

                {sec.sectionKey === 'about_disciplines' && (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Services Heading</label>
                        <input
                          className="field__control"
                          value={c.title || ''}
                          onChange={(e) =>
                            updateField('about_disciplines', 'title', e.target.value)
                          }
                        />
                      </div>
                      <div className="field">
                        <label className="field__label">Italic Accent</label>
                        <input
                          className="field__control"
                          value={c.italicWord || ''}
                          onChange={(e) =>
                            updateField('about_disciplines', 'italicWord', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label className="field__label">Description</label>
                      <input
                        className="field__control"
                        value={c.description || ''}
                        onChange={(e) =>
                          updateField('about_disciplines', 'description', e.target.value)
                        }
                      />
                    </div>
                    <div className="form-row-two">
                      <div className="field">
                        <label className="field__label">Studio Visit Box Title</label>
                        <input
                          className="field__control"
                          value={c.contactTitle || ''}
                          onChange={(e) =>
                            updateField('about_disciplines', 'contactTitle', e.target.value)
                          }
                        />
                      </div>
                      <label
                        className="admin-checkbox"
                        style={{ alignSelf: 'end', paddingBottom: '0.6rem' }}
                      >
                        <input
                          type="checkbox"
                          checked={c.showContactBlock !== false}
                          onChange={(e) =>
                            updateField(
                              'about_disciplines',
                              'showContactBlock',
                              e.target.checked
                            )
                          }
                        />
                        <span>Show Studio Contact Box on About Page</span>
                      </label>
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
