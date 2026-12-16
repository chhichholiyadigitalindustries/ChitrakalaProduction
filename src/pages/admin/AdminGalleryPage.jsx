import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listAdminAlbums } from '../../services/admin/adminAlbumService.js';
import {
  bulkUpdatePhotoOrder,
  deleteAdminPhoto,
  listAdminPhotos,
  togglePhotoFeatured,
  updateAdminPhotoMetadata,
} from '../../services/admin/adminGalleryService.js';
import {
  STORAGE_BUCKETS,
  resolveStorageImageUrl,
} from '../../services/storageService.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminGalleryPage() {
  const { pushToast } = useToast();
  const [photos, setPhotos] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [albumFilter, setAlbumFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Bulk selection & ordering foundation for Step 10 media upload workflow
  const [selectedIds, setSelectedIds] = useState([]);
  const [orderDrafts, setOrderDrafts] = useState({});
  const [savingOrder, setSavingOrder] = useState(false);

  const [editingPhoto, setEditingPhoto] = useState(null);
  const [metaForm, setMetaForm] = useState({
    image_title: '',
    image_description: '',
    aspect_ratio: '4/5',
    display_order: 0,
    is_featured: false,
  });
  const [savingMeta, setSavingMeta] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [photoRes, albumRes] = await Promise.all([
      listAdminPhotos(),
      listAdminAlbums(),
    ]);
    setConfigured(photoRes.configured);
    setPhotos(photoRes.data || []);
    setAlbums(albumRes.data || []);
    setError(photoRes.error);
    setSelectedIds([]);
    setOrderDrafts({});
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categories = useMemo(() => {
    const set = new Set(
      photos.map((p) => p.albums?.category).filter(Boolean)
    );
    return Array.from(set);
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return photos.filter((p) => {
      if (q) {
        const titleMatch = (p.image_title || '').toLowerCase().includes(q);
        const descMatch = (p.image_description || '').toLowerCase().includes(q);
        if (!titleMatch && !descMatch) return false;
      }
      if (albumFilter !== 'all' && p.album_id !== albumFilter) return false;
      if (categoryFilter !== 'all' && p.albums?.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [photos, search, albumFilter, categoryFilter]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openEditModal = (photo) => {
    setEditingPhoto(photo);
    setMetaForm({
      image_title: photo.image_title || '',
      image_description: photo.image_description || '',
      aspect_ratio: photo.aspect_ratio || '4/5',
      display_order: photo.display_order ?? 0,
      is_featured: Boolean(photo.is_featured),
    });
  };

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    if (!editingPhoto) return;
    setSavingMeta(true);
    const res = await updateAdminPhotoMetadata(editingPhoto.id, metaForm);
    setSavingMeta(false);

    if (!res.ok) {
      pushToast({ title: 'Update Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Metadata Updated',
      message: 'Photograph metadata saved.',
    });
    setEditingPhoto(null);
    loadData();
  };

  const handleToggleFeatured = async (photo) => {
    const res = await togglePhotoFeatured(photo.id, !photo.is_featured);
    if (!res.ok) {
      pushToast({ title: 'Error', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: !photo.is_featured ? 'Featured Selected' : 'Removed from Featured',
      message: photo.image_title || 'Photograph updated.',
    });
    loadData();
  };

  const handleSaveBulkOrder = async () => {
    const entries = Object.entries(orderDrafts).map(([id, display_order]) => ({
      id,
      display_order,
    }));
    if (entries.length === 0) return;

    setSavingOrder(true);
    const res = await bulkUpdatePhotoOrder(entries);
    setSavingOrder(false);

    if (!res.ok) {
      pushToast({ title: 'Reorder Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Order Saved',
      message: `Updated display order for ${entries.length} plate(s).`,
    });
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteAdminPhoto(deleteTarget.id);
    setDeleting(false);

    if (!res.ok) {
      pushToast({ title: 'Delete Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Photo Deleted',
      message: 'Photograph record removed from gallery.',
    });
    setDeleteTarget(null);
    loadData();
  };

  return (
    <>
      <PageMeta
        title="Photo Gallery | Admin"
        description="Manage uploaded wedding photographs and metadata."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Plates &amp; Metadata</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Photo Gallery
          </h1>
        </div>

        <div className="admin-row-actions">
          <Link to="/admin/dashboard/albums" className="btn btn--primary">
            Create &amp; Upload in Albums →
          </Link>
          {Object.keys(orderDrafts).length > 0 && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleSaveBulkOrder}
              disabled={savingOrder}
            >
              {savingOrder ? 'Saving Order…' : 'Save Display Order'}
            </button>
          )}
        </div>
      </div>

      {!configured && (
        <div className="form-status" role="status">
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            Connect Supabase in <code>.env.local</code> to inspect and curate
            uploaded album photographs.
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

      <div className="admin-toolbar">
        <input
          type="search"
          className="field__control admin-toolbar__search"
          placeholder="Search photo title or caption…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search photographs"
        />

        <select
          className="field__control"
          value={albumFilter}
          onChange={(e) => setAlbumFilter(e.target.value)}
          aria-label="Filter by album"
        >
          <option value="all">All Albums</option>
          {albums.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>

        <select
          className="field__control"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {selectedIds.length > 0 && (
          <span className="admin-badge admin-badge--gold">
            {selectedIds.length} Selected (Bulk Actions Ready)
          </span>
        )}
      </div>

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '240px' }} />
      ) : filteredPhotos.length === 0 ? (
        <div className="admin-empty-state">
          <h2 className="heading-md">No photographs found</h2>
          <p className="body-copy">
            Photographs inserted into <code>album_images</code> will appear here
            with full metadata editing, featured selection, and bulk ordering.
          </p>
        </div>
      ) : (
        <div className="admin-cards-grid">
          {filteredPhotos.map((photo) => {
            const isSelected = selectedIds.includes(photo.id);
            const currentOrder =
              orderDrafts[photo.id] !== undefined
                ? orderDrafts[photo.id]
                : photo.display_order ?? 0;

            return (
              <article key={photo.id} className="admin-media-card">
                <div className="admin-media-card__img-wrap">
                  <img
                    src={resolveStorageImageUrl(
                      photo.image_url || photo.image_path || photo.storage_path,
                      STORAGE_BUCKETS.WEDDING_PHOTOS
                    )}
                    alt={photo.image_alt || photo.image_title || 'Album photograph'}
                    loading="lazy"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(photo.id)}
                    />
                    <span style={{ fontSize: '0.78rem' }}>Select</span>
                  </label>

                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    {photo.is_featured && (
                      <span className="admin-badge admin-badge--gold">
                        Featured
                      </span>
                    )}
                    <span className="admin-badge">{photo.aspect_ratio}</span>
                  </div>
                </div>

                <div>
                  <strong style={{ fontWeight: 500 }}>
                    {photo.image_title || 'Untitled Plate'}
                  </strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                    {photo.albums?.title || 'Unassigned Album'} ·{' '}
                    {photo.albums?.category || '—'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <label
                    htmlFor={`order-${photo.id}`}
                    style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}
                  >
                    Order
                  </label>
                  <input
                    id={`order-${photo.id}`}
                    type="number"
                    className="field__control"
                    style={{ width: '84px', minHeight: '34px', padding: '0.25rem 0.5rem' }}
                    value={currentOrder}
                    onChange={(e) =>
                      setOrderDrafts((prev) => ({
                        ...prev,
                        [photo.id]: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => openEditModal(photo)}
                  >
                    Edit / Details
                  </button>
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => handleToggleFeatured(photo)}
                  >
                    {photo.is_featured ? 'Unfeature' : 'Feature'}
                  </button>
                  <button
                    type="button"
                    className="admin-btn-sm admin-btn-sm--danger"
                    onClick={() => setDeleteTarget(photo)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingPhoto && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel" style={{ maxWidth: '580px' }}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">Photograph Metadata</span>
                <h2 className="heading-md" style={{ marginTop: '0.35rem' }}>
                  Edit Image Details
                </h2>
              </div>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setEditingPhoto(null)}
              >
                Close
              </button>
            </div>

            <div className="modal-media" style={{ maxHeight: '240px' }}>
              <img
                src={editingPhoto.image_url}
                alt={editingPhoto.image_title || 'Preview'}
                style={{ maxHeight: '240px' }}
              />
            </div>

            <form
              onSubmit={handleSaveMeta}
              style={{ display: 'grid', gap: '1rem' }}
            >
              <div className="field">
                <label className="field__label" htmlFor="img-title">
                  Image Title
                </label>
                <input
                  id="img-title"
                  className="field__control"
                  value={metaForm.image_title}
                  onChange={(e) =>
                    setMetaForm((p) => ({ ...p, image_title: e.target.value }))
                  }
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="img-desc">
                  Caption / Description
                </label>
                <textarea
                  id="img-desc"
                  className="field__control field__textarea"
                  value={metaForm.image_description}
                  onChange={(e) =>
                    setMetaForm((p) => ({
                      ...p,
                      image_description: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="form-row-two">
                <div className="field">
                  <label className="field__label" htmlFor="img-ratio">
                    Aspect Ratio
                  </label>
                  <select
                    id="img-ratio"
                    className="field__control"
                    value={metaForm.aspect_ratio}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        aspect_ratio: e.target.value,
                      }))
                    }
                  >
                    <option value="4/5">4/5 (Portrait)</option>
                    <option value="3/2">3/2 (Landscape)</option>
                    <option value="16/9">16/9 (Wide)</option>
                  </select>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="img-order">
                    Display Order
                  </label>
                  <input
                    id="img-order"
                    type="number"
                    className="field__control"
                    value={metaForm.display_order}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        display_order: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={metaForm.is_featured}
                  onChange={(e) =>
                    setMetaForm((p) => ({
                      ...p,
                      is_featured: e.target.checked,
                    }))
                  }
                />
                <span>Featured photograph</span>
              </label>

              <div className="admin-auth-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditingPhoto(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={savingMeta}
                >
                  {savingMeta ? 'Saving…' : 'Save Metadata'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Photograph"
        message={`Remove "${deleteTarget?.image_title || 'this photograph'}" from the database?`}
        confirmLabel="Delete Photo"
        destructive
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
