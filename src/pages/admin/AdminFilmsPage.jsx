import { useCallback, useEffect, useRef, useState } from 'react';
import { FILM_CATEGORIES } from '../../data/placeholderMedia.js';
import { clearPublicQueryCache } from '../../lib/queryCache.js';
import { listAdminAlbums } from '../../services/admin/adminAlbumService.js';
import { listAdminCategories } from '../../services/admin/adminCategoryService.js';
import { slugify } from '../../services/admin/adminDashboardService.js';
import {
  createAdminFilm,
  deleteAdminFilm,
  listAdminFilms,
  toggleFilmPublished,
  updateAdminFilm,
} from '../../services/admin/adminFilmService.js';
import {
  STORAGE_BUCKETS,
  uploadMediaFile,
} from '../../services/storageService.js';
import CmsImageField from '../../components/admin/CmsImageField.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';
import VideoModal from '../../components/ui/VideoModal.jsx';

const EMPTY_FILM = {
  title: '',
  slug: '',
  description: '',
  couple_names: '',
  category: 'Wedding Highlights',
  album_id: '',
  thumbnail_url: '',
  video_url: '',
  is_featured: false,
  is_published: false,
  display_order: 0,
};

export default function AdminFilmsPage() {
  const { pushToast } = useToast();
  const [films, setFilms] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [categories, setCategories] = useState(
    FILM_CATEGORIES.filter((c) => c !== 'All Films')
  );
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FILM);
  const [saving, setSaving] = useState(false);

  const [previewFilm, setPreviewFilm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const videoInputRef = useRef(null);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);

  const handleVideoFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoUploading(true);
    setVideoProgress(0);
    const res = await uploadMediaFile({
      bucket: STORAGE_BUCKETS.WEDDING_VIDEOS,
      folder: form.slug || 'films',
      file,
      onProgress: (pct) => setVideoProgress(pct),
    });
    setVideoUploading(false);
    if (videoInputRef.current) videoInputRef.current.value = '';

    if (!res.ok) {
      pushToast({ title: 'Video Upload Failed', message: res.error, type: 'error' });
      return;
    }

    setForm((p) => ({
      ...p,
      video_url: res.publicUrl,
      video_storage_path: res.path,
    }));
    pushToast({ title: 'Video Uploaded', message: 'MP4/MOV saved to Supabase Storage.' });
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [filmRes, albumRes, catRes] = await Promise.all([
      listAdminFilms(),
      listAdminAlbums(),
      listAdminCategories(),
    ]);
    setConfigured(filmRes.configured);
    setFilms(filmRes.data || []);
    setAlbums(albumRes.data || []);
    setError(filmRes.error);

    const filmCats = (catRes.data || [])
      .filter((c) => c.scope === 'film' && c.is_active)
      .map((c) => c.name);
    if (filmCats.length > 0) setCategories(filmCats);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FILM, category: categories[0] || 'Wedding Highlights' });
    setEditorOpen(true);
  };

  const openEdit = (film) => {
    setEditingId(film.id);
    setForm({
      title: film.title || '',
      slug: film.slug || '',
      description: film.description || '',
      couple_names: film.couple_names || '',
      category: film.category || categories[0] || 'Wedding Highlights',
      album_id: film.album_id || '',
      thumbnail_url: film.thumbnail_url || '',
      video_url: film.video_url || '',
      is_featured: Boolean(film.is_featured),
      is_published: Boolean(film.is_published),
      display_order: film.display_order ?? 0,
    });
    setEditorOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = editingId
      ? await updateAdminFilm(editingId, form)
      : await createAdminFilm(form);
    setSaving(false);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }

    clearPublicQueryCache('films:');
    pushToast({
      title: editingId ? 'Film Updated' : 'Film Added',
      message: `"${res.data.title}" saved.`,
    });
    setEditorOpen(false);
    loadData();
  };

  const handleTogglePublish = async (film) => {
    const res = await toggleFilmPublished(film.id, !film.is_published);
    if (!res.ok) {
      pushToast({ title: 'Error', message: res.error, type: 'error' });
      return;
    }
    clearPublicQueryCache('films:');
    pushToast({
      title: !film.is_published ? 'Film Published' : 'Moved to Draft',
      message: film.title,
    });
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteAdminFilm(deleteTarget.id);
    setDeleting(false);

    if (!res.ok) {
      pushToast({ title: 'Delete Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Film Deleted',
      message: `"${deleteTarget.title}" removed.`,
    });
    setDeleteTarget(null);
    loadData();
  };

  return (
    <>
      <PageMeta
        title="Wedding Films | Admin"
        description="Manage wedding films."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Cinema</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Wedding Films
          </h1>
        </div>
        <button type="button" className="btn btn--primary" onClick={openCreate}>
          + Add Film
        </button>
      </div>

      {!configured && (
        <div className="form-status" role="status">
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            Connect Supabase in <code>.env.local</code> to manage{' '}
            <code>wedding_films</code> records.
          </p>
        </div>
      )}

      {error && (
        <div className="form-status" role="alert">
          <p className="body-copy">{error}</p>
          <button type="button" className="btn" onClick={loadData}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '220px' }} />
      ) : films.length === 0 ? (
        <div className="admin-empty-state">
          <h2 className="heading-md">No wedding films recorded yet</h2>
          <p className="body-copy">
            Add your first wedding film to populate the public screening room.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Thumbnail</th>
                <th>Film Title</th>
                <th>Category</th>
                <th>Associated Album</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {films.map((film) => (
                <tr key={film.id}>
                  <td>
                    {film.thumbnail_url ? (
                      <img
                        src={film.thumbnail_url}
                        alt={film.title}
                        className="admin-thumb"
                      />
                    ) : (
                      <div className="admin-thumb" />
                    )}
                  </td>
                  <td>
                    <strong style={{ color: 'var(--text-ivory)', fontWeight: 500 }}>
                      {film.title}
                    </strong>
                    {film.is_featured && (
                      <div style={{ marginTop: '0.2rem' }}>
                        <span className="admin-badge admin-badge--gold">
                          Featured
                        </span>
                      </div>
                    )}
                  </td>
                  <td>{film.category}</td>
                  <td>{film.albums?.title || '—'}</td>
                  <td>
                    <span
                      className={`admin-badge ${
                        film.is_published ? 'admin-badge--published' : ''
                      }`}
                    >
                      {film.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td>
                    {film.created_at
                      ? new Date(film.created_at).toLocaleDateString('en-IN')
                      : '—'}
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="admin-btn-sm"
                        onClick={() =>
                          setPreviewFilm({
                            ...film,
                            posterSrc: film.thumbnail_url,
                            videoUrl: film.video_url,
                            section: film.category,
                          })
                        }
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        className="admin-btn-sm"
                        onClick={() => openEdit(film)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="admin-btn-sm"
                        onClick={() => handleTogglePublish(film)}
                      >
                        {film.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        className="admin-btn-sm admin-btn-sm--danger"
                        onClick={() => setDeleteTarget(film)}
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

      {/* Add / Edit Film Modal */}
      {editorOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel" style={{ maxWidth: '680px' }}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">Cinema Record</span>
                <h2 className="heading-md" style={{ marginTop: '0.35rem' }}>
                  {editingId ? 'Edit Wedding Film' : 'Add Wedding Film'}
                </h2>
              </div>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setEditorOpen(false)}
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleSave}
              style={{ display: 'grid', gap: '1.05rem' }}
            >
              <div className="form-row-two">
                <div className="field">
                  <label className="field__label" htmlFor="film-title">
                    Film Title *
                  </label>
                  <input
                    id="film-title"
                    className="field__control"
                    value={form.title}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        title: e.target.value,
                        slug: editingId ? p.slug : slugify(e.target.value),
                      }))
                    }
                    required
                  />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="film-slug">
                    Slug *
                  </label>
                  <input
                    id="film-slug"
                    className="field__control"
                    value={form.slug}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, slug: slugify(e.target.value) }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-row-two">
                <div className="field">
                  <label className="field__label" htmlFor="film-cat">
                    Category
                  </label>
                  <select
                    id="film-cat"
                    className="field__control"
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value }))
                    }
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="film-album">
                    Associated Album
                  </label>
                  <select
                    id="film-album"
                    className="field__control"
                    value={form.album_id}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, album_id: e.target.value }))
                    }
                  >
                    <option value="">None</option>
                    {albums.map((alb) => (
                      <option key={alb.id} value={alb.id}>
                        {alb.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="film-video">
                  Video Stream URL or Upload MP4/MOV *
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                  <input
                    id="film-video"
                    type="url"
                    className="field__control"
                    style={{ flex: '1 1 260px' }}
                    value={form.video_url}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, video_url: e.target.value }))
                    }
                    placeholder="https://..."
                    required
                  />
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/quicktime"
                    onChange={handleVideoFileUpload}
                    style={{ display: 'none' }}
                  />
                  <button
                    type="button"
                    className="admin-btn-sm"
                    disabled={videoUploading}
                    onClick={() => videoInputRef.current?.click()}
                  >
                    {videoUploading ? `Uploading ${videoProgress}%` : 'Upload Video'}
                  </button>
                </div>
              </div>

              <CmsImageField
                id="film-thumb"
                label="Film Thumbnail Cover"
                value={form.thumbnail_url}
                onChange={(val) => setForm((p) => ({ ...p, thumbnail_url: val }))}
                bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
                folder={form.slug ? `film-thumb-${form.slug}` : 'film-thumbnails'}
              />

              <div className="field">
                <label className="field__label" htmlFor="film-desc">
                  Description
                </label>
                <textarea
                  id="film-desc"
                  className="field__control field__textarea"
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </div>

              <div className="admin-auth-row">
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={form.is_published}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, is_published: e.target.checked }))
                    }
                  />
                  <span>Published</span>
                </label>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, is_featured: e.target.checked }))
                    }
                  />
                  <span>Featured Film</span>
                </label>
              </div>

              <div className="admin-auth-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditorOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : editingId ? 'Save Film' : 'Add Film'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <VideoModal film={previewFilm} onClose={() => setPreviewFilm(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Wedding Film"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Film"
        destructive
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
