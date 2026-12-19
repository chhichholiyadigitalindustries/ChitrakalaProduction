import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PHOTOGRAPHY_CATEGORIES } from '../../config/photographyCategories.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { listAdminAlbums } from '../../services/admin/adminAlbumService.js';
import {
  listAdminCategories,
  syncDefaultPhotographyCategories,
} from '../../services/admin/adminCategoryService.js';
import {
  bulkUpdatePhotoOrder,
  deleteAdminPhoto,
  listAdminPhotos,
  togglePhotoFeatured,
  updateAdminPhotoMetadata,
  uploadCategoryPhoto,
} from '../../services/admin/adminGalleryService.js';
import {
  BUCKET_RULES,
  STORAGE_BUCKETS,
  resolveStorageImageUrl,
  validateMediaFile,
} from '../../services/storageService.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

function makeQueueId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function titleFromFilename(name) {
  return (name || '')
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
}

export default function AdminGalleryPage() {
  const { pushToast } = useToast();
  const { status: authStatus, isAuthorizedAdmin } = useAuth();

  const [photos, setPhotos] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [needsMigration, setNeedsMigration] = useState(false);

  // Category navigation & filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [uploadCategory, setUploadCategory] = useState(PHOTOGRAPHY_CATEGORIES[0]);
  const [albumFilter, setAlbumFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Multi-image upload queue with pre-save previews & metadata
  const [uploadQueue, setUploadQueue] = useState([]);
  const [selectionErrors, setSelectionErrors] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [syncingCats, setSyncingCats] = useState(false);

  // Ordering & editing state
  const [orderDrafts, setOrderDrafts] = useState({});
  const [savingOrder, setSavingOrder] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [metaForm, setMetaForm] = useState({
    image_title: '',
    image_description: '',
    category: PHOTOGRAPHY_CATEGORIES[0],
    aspect_ratio: '4/5',
    display_order: 0,
    is_published: true,
    is_featured: false,
  });
  const [savingMeta, setSavingMeta] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const blobUrlsRef = useRef(new Set());
  const sessionReady = authStatus !== 'loading' && isAuthorizedAdmin;
  const maxImageLabel =
    BUCKET_RULES[STORAGE_BUCKETS.WEDDING_PHOTOS]?.maxLabel || '20 MB';

  const revokeAllBlobs = useCallback(() => {
    blobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    blobUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => revokeAllBlobs();
  }, [revokeAllBlobs]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [photoRes, albumRes, catRes] = await Promise.all([
      listAdminPhotos(),
      listAdminAlbums(),
      listAdminCategories(),
    ]);
    setConfigured(photoRes.configured);
    setPhotos(photoRes.data || []);
    setAlbums(albumRes.data || []);
    setDbCategories(catRes.data || []);
    setError(photoRes.error || catRes.error);
    setOrderDrafts({});
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Organized category list: merges canonical 11 photography categories with any custom DB album categories
  const photographyCategories = useMemo(() => {
    const activeDb = (dbCategories || []).filter(
      (c) => c.scope === 'album' && c.is_active
    );
    const activeNames = new Set(activeDb.map((c) => c.name));
    const ordered = [...PHOTOGRAPHY_CATEGORIES];
    activeDb.forEach((c) => {
      if (!ordered.includes(c.name)) {
        ordered.push(c.name);
      }
    });
    return { ordered, activeDbNames: activeNames };
  }, [dbCategories]);

  const missingCoreCategories = useMemo(() => {
    if (!configured || loading) return [];
    const active = photographyCategories.activeDbNames;
    if (active.size === 0) return PHOTOGRAPHY_CATEGORIES;
    return PHOTOGRAPHY_CATEGORIES.filter((name) => !active.has(name));
  }, [configured, loading, photographyCategories]);

  // Image counts per category
  const categoryCounts = useMemo(() => {
    const counts = {};
    photographyCategories.ordered.forEach((cat) => {
      counts[cat] = 0;
    });
    photos.forEach((p) => {
      const cat = p.effectiveCategory || p.category || p.albums?.category;
      if (cat) {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    });
    return counts;
  }, [photos, photographyCategories]);

  const handleSelectCategoryTab = (cat) => {
    setSelectedCategory(cat);
    if (cat !== 'All') {
      setUploadCategory(cat);
    }
  };

  const handleSyncCategories = async () => {
    setSyncingCats(true);
    const res = await syncDefaultPhotographyCategories();
    setSyncingCats(false);
    if (!res.ok) {
      pushToast({ title: 'Sync Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: 'Categories Synced',
      message: 'All 11 photography categories are active in Supabase.',
    });
    loadData();
  };

  const addFilesToQueue = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const existingFp = new Set(
      uploadQueue.map(
        (item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`
      )
    );
    const nextErrors = [];
    const nextItems = [];

    incoming.forEach((file) => {
      const fp = `${file.name}:${file.size}:${file.lastModified}`;
      if (existingFp.has(fp)) {
        nextErrors.push(`"${file.name}" is already in the upload queue.`);
        return;
      }
      const check = validateMediaFile(file, STORAGE_BUCKETS.WEDDING_PHOTOS);
      if (!check.valid) {
        nextErrors.push(check.error);
        return;
      }
      existingFp.add(fp);
      const previewUrl = URL.createObjectURL(file);
      blobUrlsRef.current.add(previewUrl);
      nextItems.push({
        queueId: makeQueueId(),
        file,
        previewUrl,
        title: titleFromFilename(file.name),
        description: '',
        aspect_ratio: '4/5',
        progress: 0,
        status: 'pending', // 'pending' | 'uploading' | 'done' | 'error'
        error: null,
      });
    });

    setSelectionErrors(nextErrors);
    if (nextItems.length > 0) {
      setUploadQueue((prev) => [...prev, ...nextItems]);
    }
  };

  const removeQueueItem = (queueId) => {
    setUploadQueue((prev) => {
      const target = prev.find((q) => q.queueId === queueId);
      if (target?.previewUrl && blobUrlsRef.current.has(target.previewUrl)) {
        URL.revokeObjectURL(target.previewUrl);
        blobUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((q) => q.queueId !== queueId);
    });
  };

  const clearQueue = () => {
    uploadQueue.forEach((q) => {
      if (q.previewUrl && blobUrlsRef.current.has(q.previewUrl)) {
        URL.revokeObjectURL(q.previewUrl);
        blobUrlsRef.current.delete(q.previewUrl);
      }
    });
    setUploadQueue([]);
    setSelectionErrors([]);
  };

  const updateQueueItem = (queueId, patch) => {
    setUploadQueue((prev) =>
      prev.map((q) => (q.queueId === queueId ? { ...q, ...patch } : q))
    );
  };

  const handleUploadQueue = async () => {
    if (!sessionReady) {
      pushToast({
        title: 'Session Check',
        message: 'Verify active admin authentication before uploading.',
        type: 'error',
      });
      return;
    }

    if (!uploadCategory) {
      pushToast({
        title: 'Select Category',
        message: 'Please select a photography category first.',
        type: 'error',
      });
      return;
    }

    const pendingItems = uploadQueue.filter((q) => q.status !== 'done');
    if (pendingItems.length === 0) return;

    setUploadingBatch(true);
    setSelectionErrors([]);

    // Start new order indices after existing photos in that category
    const maxOrder = photos
      .filter((p) => (p.effectiveCategory || p.category) === uploadCategory)
      .reduce((acc, p) => Math.max(acc, Number(p.display_order) || 0), 0);

    let successCount = 0;
    let firstError = null;

    for (let i = 0; i < pendingItems.length; i += 1) {
      const item = pendingItems[i];
      updateQueueItem(item.queueId, {
        status: 'uploading',
        progress: 5,
        error: null,
      });

      const res = await uploadCategoryPhoto({
        category: uploadCategory,
        file: item.file,
        imageTitle: item.title,
        imageDescription: item.description,
        aspectRatio: item.aspect_ratio,
        displayOrder: maxOrder + i + 1,
        isPublished: true,
        onProgress: (pct) => {
          updateQueueItem(item.queueId, { progress: pct });
        },
      });

      if (!res.ok) {
        if (res.needsMigration) {
          setNeedsMigration(true);
        }
        firstError = firstError || res.error;
        updateQueueItem(item.queueId, {
          status: 'error',
          progress: 0,
          error: res.error,
        });
      } else {
        successCount += 1;
        updateQueueItem(item.queueId, {
          status: 'done',
          progress: 100,
          error: null,
        });
      }
    }

    setUploadingBatch(false);

    if (successCount > 0) {
      pushToast({
        title: 'Upload Complete',
        message: `Uploaded ${successCount} image${successCount === 1 ? '' : 's'} into "${uploadCategory}".`,
      });
      // Remove completed items from queue cleanly
      setUploadQueue((prev) => {
        prev
          .filter((q) => q.status === 'done')
          .forEach((q) => {
            if (q.previewUrl && blobUrlsRef.current.has(q.previewUrl)) {
              URL.revokeObjectURL(q.previewUrl);
              blobUrlsRef.current.delete(q.previewUrl);
            }
          });
        return prev.filter((q) => q.status !== 'done');
      });
      setSelectedCategory(uploadCategory);
      await loadData();
    }

    if (firstError) {
      pushToast({
        title: 'Some Uploads Failed',
        message: firstError,
        type: 'error',
      });
    }
  };

  const filteredPhotos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return photos.filter((p) => {
      const cat = p.effectiveCategory || p.category || p.albums?.category || '';
      if (selectedCategory !== 'All' && cat !== selectedCategory) {
        return false;
      }
      if (albumFilter === 'direct' && p.album_id !== null) return false;
      if (
        albumFilter !== 'all' &&
        albumFilter !== 'direct' &&
        p.album_id !== albumFilter
      ) {
        return false;
      }
      if (q) {
        const titleMatch = (p.image_title || '').toLowerCase().includes(q);
        const descMatch = (p.image_description || '').toLowerCase().includes(q);
        const catMatch = cat.toLowerCase().includes(q);
        if (!titleMatch && !descMatch && !catMatch) return false;
      }
      return true;
    });
  }, [photos, selectedCategory, albumFilter, search]);

  const handleMovePhoto = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= filteredPhotos.length) return;

    const reordered = [...filteredPhotos];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    const updates = reordered.map((item, idx) => ({
      id: item.id,
      display_order: idx + 1,
    }));

    setSavingOrder(true);
    const res = await bulkUpdatePhotoOrder(updates);
    setSavingOrder(false);

    if (!res.ok) {
      pushToast({ title: 'Reorder Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Order Updated',
      message: 'Category gallery image sequence saved.',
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
      message: `Updated display order for ${entries.length} image(s).`,
    });
    loadData();
  };

  const openEditModal = (photo) => {
    setEditingPhoto(photo);
    setMetaForm({
      image_title: photo.image_title || '',
      image_description: photo.image_description || '',
      category:
        photo.effectiveCategory ||
        photo.category ||
        photo.albums?.category ||
        PHOTOGRAPHY_CATEGORIES[0],
      aspect_ratio: photo.aspect_ratio || '4/5',
      display_order: photo.display_order ?? 0,
      is_published: photo.effectivePublished !== false,
      is_featured: Boolean(photo.is_featured),
    });
  };

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    if (!editingPhoto) return;
    setSavingMeta(true);

    const payload = {
      image_title: metaForm.image_title,
      image_description: metaForm.image_description,
      aspect_ratio: metaForm.aspect_ratio,
      display_order: metaForm.display_order,
      is_featured: metaForm.is_featured,
    };

    if (!editingPhoto.album_id) {
      payload.category = metaForm.category;
      payload.is_published = metaForm.is_published;
    }

    const res = await updateAdminPhotoMetadata(editingPhoto.id, payload);
    setSavingMeta(false);

    if (!res.ok) {
      pushToast({ title: 'Update Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Details Saved',
      message: 'Photograph title, description, and category updated.',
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
      title: 'Image Deleted',
      message: 'Removed photograph from Supabase Storage and gallery.',
    });
    setDeleteTarget(null);
    loadData();
  };

  return (
    <>
      <PageMeta
        title="Photo Gallery & Categories | Admin"
        description="Upload, organize, edit, and reorder category photographs in Supabase."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Category Plates &amp; Uploads</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Photo Gallery
          </h1>
        </div>

        <div className="admin-row-actions">
          {missingCoreCategories.length > 0 && (
            <button
              type="button"
              className="btn"
              onClick={handleSyncCategories}
              disabled={syncingCats || !sessionReady}
            >
              {syncingCats
                ? 'Syncing Categories…'
                : 'Sync 11 Photography Categories'}
            </button>
          )}
          <Link to="/admin/dashboard/albums" className="btn">
            Wedding Albums →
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
            Connect Supabase in <code>.env.local</code> to upload and curate
            category photography.
          </p>
        </div>
      )}

      {needsMigration && (
        <div className="form-status" role="alert">
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            <strong>One-time database step needed:</strong> Run{' '}
            <code>supabase/migrations/009_photography_categories_and_gallery.sql</code>{' '}
            in your Supabase Dashboard SQL Editor to enable standalone category
            uploads in <code>album_images</code>.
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

      {/* 1. Organized 11 Photography Categories Strip with Live Image Counts */}
      <section className="admin-panel-box" style={{ display: 'grid', gap: '1rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div>
            <span className="eyebrow">1 · Select Category</span>
            <p className="body-copy" style={{ fontSize: '0.86rem', marginTop: '0.2rem' }}>
              Click any photography category to view its images and target new uploads there.
            </p>
          </div>
          <span className="admin-badge admin-badge--gold">
            {photos.length} Total Image{photos.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="admin-cat-strip" role="tablist" aria-label="Photography categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            className={`admin-cat-pill ${
              selectedCategory === 'All' ? 'admin-cat-pill--active' : ''
            }`}
            onClick={() => handleSelectCategoryTab('All')}
          >
            <span>All Categories</span>
            <span className="admin-cat-pill__count">{photos.length}</span>
          </button>

          {photographyCategories.ordered.map((cat) => {
            const count = categoryCounts[cat] || 0;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                className={`admin-cat-pill ${active ? 'admin-cat-pill--active' : ''}`}
                onClick={() => handleSelectCategoryTab(cat)}
              >
                <span>{cat}</span>
                <span className="admin-cat-pill__count">{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Multi-Image Category Upload Panel with Pre-Save Previews */}
      <section className="album-studio-panel">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'grid', gap: '0.35rem' }}>
            <span className="eyebrow">2 · Upload Images to Category</span>
            <h2 className="heading-md" style={{ margin: 0 }}>
              Add Photographs
            </h2>
          </div>

          <div className="field" style={{ minWidth: '240px', maxWidth: '320px', width: '100%' }}>
            <label className="field__label" htmlFor="upload-category-select">
              Target Category
            </label>
            <select
              id="upload-category-select"
              className="field__control"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              disabled={uploadingBatch}
            >
              {photographyCategories.ordered.map((cat) => (
                <option key={cat} value={cat}>
                  {cat} ({categoryCounts[cat] || 0})
                </option>
              ))}
            </select>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={(e) => {
            addFilesToQueue(e.target.files);
            e.target.value = '';
          }}
          style={{ display: 'none' }}
        />

        <div
          role="button"
          tabIndex={0}
          className={`album-dropzone ${
            dragActive ? 'album-dropzone--active' : ''
          } ${!sessionReady || uploadingBatch ? 'album-dropzone--disabled' : ''}`}
          onClick={() => {
            if (!sessionReady || uploadingBatch) return;
            fileInputRef.current?.click();
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && sessionReady && !uploadingBatch) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (sessionReady && !uploadingBatch) setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (!sessionReady || uploadingBatch) return;
            addFilesToQueue(e.dataTransfer?.files);
          }}
        >
          <span className="eyebrow">Drag &amp; Drop or Choose Multiple Photos</span>
          <strong style={{ color: 'var(--text-ivory)', fontWeight: 500 }}>
            Upload into “{uploadCategory}”
          </strong>
          <p className="body-copy" style={{ fontSize: '0.84rem', margin: 0 }}>
            Supported: JPG, JPEG, PNG, WebP · Maximum image size: {maxImageLabel} per image
          </p>
          <span className="btn" style={{ marginTop: '0.35rem' }}>
            Select Images
          </span>
        </div>

        {selectionErrors.length > 0 && (
          <div className="form-status" role="alert">
            {selectionErrors.map((err, i) => (
              <p key={i} className="body-copy" style={{ fontSize: '0.84rem', margin: 0 }}>
                {err}
              </p>
            ))}
          </div>
        )}

        {uploadQueue.length > 0 && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.85rem',
              }}
            >
              <span className="admin-badge admin-badge--gold">
                {uploadQueue.length} Image{uploadQueue.length === 1 ? '' : 's'} Ready for “{uploadCategory}”
              </span>
              <div className="admin-row-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={clearQueue}
                  disabled={uploadingBatch}
                >
                  Clear Queue
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleUploadQueue}
                  disabled={uploadingBatch || !sessionReady}
                >
                  {uploadingBatch
                    ? 'Uploading to Supabase…'
                    : `Upload & Save ${uploadQueue.length} Image${uploadQueue.length === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>

            <div className="album-slots-grid">
              {uploadQueue.map((item, idx) => (
                <article
                  key={item.queueId}
                  className={`album-slot-card ${
                    item.status === 'error' ? 'album-slot-card--error' : ''
                  }`}
                >
                  <div className="album-slot-card__media">
                    <img src={item.previewUrl} alt={item.title || 'Upload preview'} />
                    <span className="album-slot__index-tag">
                      #{idx + 1}
                    </span>
                  </div>

                  {item.status === 'uploading' && (
                    <div className="album-progress-track" aria-label="Upload progress">
                      <div
                        className="album-progress-fill"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}

                  {item.error && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.78rem',
                        color: '#e59898',
                      }}
                    >
                      {item.error}
                    </p>
                  )}

                  <div className="field">
                    <label
                      className="field__label"
                      htmlFor={`q-title-${item.queueId}`}
                    >
                      Image Title
                    </label>
                    <input
                      id={`q-title-${item.queueId}`}
                      className="field__control"
                      value={item.title}
                      disabled={uploadingBatch}
                      onChange={(e) =>
                        updateQueueItem(item.queueId, { title: e.target.value })
                      }
                      placeholder="e.g. Haldi Courtyard Portrait"
                    />
                  </div>

                  <div className="field">
                    <label
                      className="field__label"
                      htmlFor={`q-desc-${item.queueId}`}
                    >
                      Description (Optional)
                    </label>
                    <input
                      id={`q-desc-${item.queueId}`}
                      className="field__control"
                      value={item.description}
                      disabled={uploadingBatch}
                      onChange={(e) =>
                        updateQueueItem(item.queueId, {
                          description: e.target.value,
                        })
                      }
                      placeholder="Short editorial caption"
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <div className="field" style={{ flex: 1 }}>
                      <label
                        className="field__label"
                        htmlFor={`q-ratio-${item.queueId}`}
                      >
                        Frame Ratio
                      </label>
                      <select
                        id={`q-ratio-${item.queueId}`}
                        className="field__control"
                        value={item.aspect_ratio}
                        disabled={uploadingBatch}
                        onChange={(e) =>
                          updateQueueItem(item.queueId, {
                            aspect_ratio: e.target.value,
                          })
                        }
                      >
                        <option value="4/5">4/5 (Portrait)</option>
                        <option value="3/2">3/2 (Landscape)</option>
                        <option value="16/9">16/9 (Wide)</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      className="admin-btn-sm admin-btn-sm--danger"
                      disabled={uploadingBatch}
                      onClick={() => removeQueueItem(item.queueId)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Filter Toolbar for Uploaded Images */}
      <div className="admin-toolbar">
        <input
          type="search"
          className="field__control admin-toolbar__search"
          placeholder="Search photo title, description, or category…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search uploaded photographs"
        />

        <select
          className="field__control"
          value={selectedCategory}
          onChange={(e) => handleSelectCategoryTab(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All Categories ({photos.length})</option>
          {photographyCategories.ordered.map((cat) => (
            <option key={cat} value={cat}>
              {cat} ({categoryCounts[cat] || 0})
            </option>
          ))}
        </select>

        <select
          className="field__control"
          value={albumFilter}
          onChange={(e) => setAlbumFilter(e.target.value)}
          aria-label="Filter by source"
        >
          <option value="all">All Image Sources</option>
          <option value="direct">Direct Category Uploads Only</option>
          {albums.map((a) => (
            <option key={a.id} value={a.id}>
              Album: {a.title}
            </option>
          ))}
        </select>
      </div>

      {/* 4. Uploaded Images Grid or Empty State */}
      {loading ? (
        <div className="editorial-skeleton" style={{ height: '240px' }} />
      ) : filteredPhotos.length === 0 ? (
        <div className="admin-empty-state">
          <h2 className="heading-md">
            {selectedCategory === 'All'
              ? 'No photographs uploaded yet'
              : `No photographs in "${selectedCategory}" yet`}
          </h2>
          <p className="body-copy">
            {selectedCategory === 'All'
              ? 'Select a category above and choose images to begin building your portfolio gallery.'
              : `Use the uploader above to add photographs directly into ${selectedCategory}.`}
          </p>
        </div>
      ) : (
        <div className="admin-cards-grid">
          {filteredPhotos.map((photo, index) => {
            const catLabel =
              photo.effectiveCategory || photo.category || photo.albums?.category || 'Uncategorized';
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
                    alt={photo.image_alt || photo.image_title || catLabel}
                    loading="lazy"
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.4rem',
                  }}
                >
                  <span className="admin-badge admin-badge--gold">{catLabel}</span>
                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                    {photo.is_featured && (
                      <span className="admin-badge admin-badge--gold">Featured</span>
                    )}
                    <span
                      className={`admin-badge ${
                        photo.effectivePublished !== false ? 'admin-badge--published' : ''
                      }`}
                    >
                      {photo.effectivePublished !== false ? 'Public' : 'Draft'}
                    </span>
                    <span className="admin-badge">{photo.aspect_ratio}</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: '0.25rem' }}>
                  <strong style={{ fontWeight: 500 }}>
                    {photo.image_title || 'Untitled Plate'}
                  </strong>
                  {photo.image_description && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.8rem',
                        color: 'var(--text-muted)',
                        lineHeight: 1.45,
                      }}
                    >
                      {photo.image_description}
                    </p>
                  )}
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                    {photo.albums?.title
                      ? `Album: ${photo.albums.title}`
                      : 'Direct Category Upload'}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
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
                      style={{
                        width: '74px',
                        minHeight: '32px',
                        padding: '0.2rem 0.45rem',
                      }}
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
                      disabled={index === 0 || savingOrder}
                      onClick={() => handleMovePhoto(index, -1)}
                      title="Move earlier"
                      aria-label="Move image earlier"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="admin-btn-sm"
                      disabled={index === filteredPhotos.length - 1 || savingOrder}
                      onClick={() => handleMovePhoto(index, 1)}
                      title="Move later"
                      aria-label="Move image later"
                    >
                      ↓
                    </button>
                  </div>
                </div>

                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => openEditModal(photo)}
                  >
                    Edit Title / Info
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
                  Description / Caption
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

              {!editingPhoto.album_id && (
                <div className="field">
                  <label className="field__label" htmlFor="img-category">
                    Category
                  </label>
                  <select
                    id="img-category"
                    className="field__control"
                    value={metaForm.category}
                    onChange={(e) =>
                      setMetaForm((p) => ({ ...p, category: e.target.value }))
                    }
                  >
                    {photographyCategories.ordered.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
                {!editingPhoto.album_id && (
                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={metaForm.is_published}
                      onChange={(e) =>
                        setMetaForm((p) => ({
                          ...p,
                          is_published: e.target.checked,
                        }))
                      }
                    />
                    <span>Visible on public website</span>
                  </label>
                )}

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
              </div>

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
                  {savingMeta ? 'Saving…' : 'Save Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Photograph"
        message={`Permanently remove "${deleteTarget?.image_title || 'this photograph'}" from Supabase Storage and the gallery?`}
        confirmLabel="Delete Photo"
        destructive
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
