import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { WEDDING_CATEGORIES } from '../../data/placeholderMedia.js';
import {
  MAX_ALBUM_PHOTOS,
  MIN_ALBUM_PHOTOS,
  createAdminAlbum,
  deleteAdminAlbum,
  listAdminAlbums,
  removeAlbumPhoto,
  replaceAlbumPhoto,
  setAlbumCoverPhoto,
  syncAlbumPhotoOrderAndMeta,
  toggleAlbumPublished,
  updateAdminAlbum,
  uploadSingleAlbumPhoto,
  validateAlbumPhotoSelection,
} from '../../services/admin/adminAlbumService.js';
import { listAdminCategories } from '../../services/admin/adminCategoryService.js';
import { slugify } from '../../services/admin/adminDashboardService.js';
import {
  STORAGE_BUCKETS,
  validateMediaFile,
  verifyStorageBucketExists,
} from '../../services/storageService.js';
import AlbumPreviewModal from '../../components/admin/AlbumPreviewModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

const EMPTY_FORM = {
  title: '',
  slug: '',
  couple_names: '',
  description: '',
  event_date: '',
  event_location: '',
  category: 'Wedding Photography',
  is_featured: false,
  display_order: 0,
};

function makeClientId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `slot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function deriveTitleFromFilename(name) {
  return (name || '')
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
}

export default function AdminAlbumsPage() {
  const { pushToast } = useToast();
  const [albums, setAlbums] = useState([]);
  const [categories, setCategories] = useState(
    WEDDING_CATEGORIES.filter((c) => c !== 'All Stories')
  );
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  // Simple Studio Mode: 'list' | 'studio'
  const [mode, setMode] = useState('list');
  const [editingAlbum, setEditingAlbum] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoSlots, setPhotoSlots] = useState([]);
  const [selectionErrors, setSelectionErrors] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(null); // null | 'draft' | 'publish'

  const [previewBundle, setPreviewBundle] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [removeUploadedTarget, setRemoveUploadedTarget] = useState(null);
  const [bucketNotice, setBucketNotice] = useState(null);

  const submittingRef = useRef(false);
  const replaceTargetRef = useRef(null);
  const replaceInputRef = useRef(null);
  const blobUrlsRef = useRef(new Set());

  const revokeAllTrackedBlobs = useCallback(() => {
    blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => revokeAllTrackedBlobs();
  }, [revokeAllTrackedBlobs]);

  const registerBlobUrl = (file) => {
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.add(url);
    return url;
  };

  const revokeSlotBlob = (slot) => {
    if (slot?.previewUrl && blobUrlsRef.current.has(slot.previewUrl)) {
      URL.revokeObjectURL(slot.previewUrl);
      blobUrlsRef.current.delete(slot.previewUrl);
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [albRes, catRes] = await Promise.all([
      listAdminAlbums(),
      listAdminCategories(),
    ]);
    setConfigured(albRes.configured);
    setAlbums(albRes.data || []);
    setError(albRes.error);

    const albumCats = (catRes.data || [])
      .filter((c) => c.scope === 'album' && c.is_active)
      .map((c) => c.name);
    if (albumCats.length > 0) {
      setCategories(albumCats);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    verifyStorageBucketExists(STORAGE_BUCKETS.WEDDING_PHOTOS).then((res) => {
      if (!res.exists && res.reason) {
        setBucketNotice(res.reason);
      } else {
        setBucketNotice(null);
      }
    });
  }, [loadData]);

  const filteredAlbums = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...albums]
      .filter((a) => {
        if (q && !a.title.toLowerCase().includes(q)) return false;
        if (categoryFilter !== 'All' && a.category !== categoryFilter) {
          return false;
        }
        if (statusFilter === 'published' && !a.is_published) return false;
        if (statusFilter === 'draft' && a.is_published) return false;
        return true;
      })
      .sort((a, b) => {
        const da = new Date(a.created_at || 0).getTime();
        const db = new Date(b.created_at || 0).getTime();
        return sortOrder === 'newest' ? db - da : da - db;
      });
  }, [albums, search, categoryFilter, statusFilter, sortOrder]);

  const openCreateStudio = () => {
    revokeAllTrackedBlobs();
    setEditingAlbum(null);
    setForm({ ...EMPTY_FORM, category: categories[0] || 'Weddings' });
    setPhotoSlots([]);
    setSelectionErrors([]);
    setMode('studio');
  };

  const openEditStudio = (album) => {
    revokeAllTrackedBlobs();
    setEditingAlbum(album);
    setForm({
      title: album.title || '',
      slug: album.slug || '',
      couple_names: album.couple_names || '',
      description: album.description || '',
      event_date: album.event_date || '',
      event_location: album.event_location || '',
      category: album.category || categories[0] || 'Weddings',
      is_featured: Boolean(album.is_featured),
      display_order: album.display_order ?? 0,
    });

    const mappedSlots = (album.photos || []).map((photo, idx) => ({
      clientId: photo.id,
      kind: 'uploaded',
      id: photo.id,
      album_id: album.id,
      image_url: photo.image_url,
      storage_path: photo.storage_path || null,
      image_title: photo.image_title || '',
      aspect_ratio: photo.aspect_ratio || '4/5',
      status: 'uploaded',
      progress: 100,
      error: null,
      isCover: album.cover_image
        ? album.cover_image === photo.image_url
        : idx === 0,
    }));

    if (mappedSlots.length > 0 && !mappedSlots.some((s) => s.isCover)) {
      mappedSlots[0].isCover = true;
    }

    setPhotoSlots(mappedSlots);
    setSelectionErrors([]);
    setMode('studio');
  };

  const closeStudio = () => {
    revokeAllTrackedBlobs();
    setMode('list');
    setEditingAlbum(null);
    setPhotoSlots([]);
    setSelectionErrors([]);
    loadData();
  };

  const handleAddFiles = (fileList) => {
    const { validFiles, errors } = validateAlbumPhotoSelection(
      fileList,
      photoSlots
    );
    setSelectionErrors(errors);

    if (validFiles.length === 0) return;

    setPhotoSlots((prev) => {
      const hasCover = prev.some((s) => s.isCover);
      const added = validFiles.map((file, idx) => ({
        clientId: makeClientId(),
        kind: 'queued',
        file,
        previewUrl: registerBlobUrl(file),
        image_title: deriveTitleFromFilename(file.name),
        aspect_ratio: '4/5',
        status: 'queued',
        progress: 0,
        error: null,
        isCover: !hasCover && idx === 0,
      }));
      return [...prev, ...added];
    });
  };

  const handleSetCover = async (targetSlot) => {
    setPhotoSlots((prev) =>
      prev.map((slot) => ({
        ...slot,
        isCover: slot.clientId === targetSlot.clientId,
      }))
    );

    if (editingAlbum && targetSlot.kind === 'uploaded' && targetSlot.image_url) {
      const res = await setAlbumCoverPhoto({
        albumId: editingAlbum.id,
        photo: targetSlot,
      });
      if (!res.ok) {
        pushToast({
          title: 'Cover Update Failed',
          message: res.error,
          type: 'error',
        });
        return;
      }
      setEditingAlbum((prev) =>
        prev
          ? {
              ...prev,
              cover_image: targetSlot.image_url,
              cover_storage_path: targetSlot.storage_path || null,
            }
          : prev
      );
      pushToast({
        title: 'Cover Photo Updated',
        message: 'Album cover updated cleanly.',
      });
    }
  };

  const handleMoveSlot = (index, delta) => {
    setPhotoSlots((prev) => {
      const targetIndex = index + delta;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  };

  const executeRemoveSlot = async (slot) => {
    if (slot.kind === 'queued') {
      revokeSlotBlob(slot);
      setPhotoSlots((prev) => {
        const next = prev.filter((item) => item.clientId !== slot.clientId);
        if (slot.isCover && next.length > 0 && !next.some((s) => s.isCover)) {
          next[0] = { ...next[0], isCover: true };
        }
        return next;
      });
      return;
    }

    const res = await removeAlbumPhoto({
      albumId: editingAlbum.id,
      photo: slot,
      currentCoverUrl: editingAlbum.cover_image,
    });
    if (!res.ok) {
      pushToast({
        title: 'Remove Failed',
        message: res.error,
        type: 'error',
      });
      return;
    }

    setPhotoSlots((prev) => {
      const next = prev.filter((item) => item.clientId !== slot.clientId);
      if (slot.isCover && next.length > 0 && !next.some((s) => s.isCover)) {
        next[0] = { ...next[0], isCover: true };
      }
      return next;
    });

    if (res.remainingCount < MIN_ALBUM_PHOTOS && editingAlbum?.is_published) {
      setEditingAlbum((prev) => (prev ? { ...prev, is_published: false } : prev));
      pushToast({
        title: 'Photo Removed · Reverted to Draft',
        message: `Album now has ${res.remainingCount} photo(s) and requires ${MIN_ALBUM_PHOTOS}–${MAX_ALBUM_PHOTOS} to stay published.`,
      });
    } else {
      pushToast({
        title: 'Photo Removed',
        message: 'Photograph deleted from album and storage.',
      });
    }
  };

  const handleRequestRemoveSlot = (slot) => {
    if (slot.kind === 'uploaded') {
      setRemoveUploadedTarget(slot);
      return;
    }
    executeRemoveSlot(slot);
  };

  const triggerReplacePicker = (slot) => {
    replaceTargetRef.current = slot;
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
      replaceInputRef.current.click();
    }
  };

  const handleReplaceFileChosen = async (e) => {
    const file = e.target.files?.[0];
    const targetSlot = replaceTargetRef.current;
    replaceTargetRef.current = null;
    if (!file || !targetSlot) return;

    const check = validateMediaFile(file, STORAGE_BUCKETS.WEDDING_PHOTOS);
    if (!check.valid) {
      setSelectionErrors([check.error]);
      return;
    }
    setSelectionErrors([]);

    if (targetSlot.kind === 'queued') {
      revokeSlotBlob(targetSlot);
      const nextPreview = registerBlobUrl(file);
      setPhotoSlots((prev) =>
        prev.map((item) =>
          item.clientId === targetSlot.clientId
            ? {
                ...item,
                file,
                previewUrl: nextPreview,
                image_title:
                  item.image_title || deriveTitleFromFilename(file.name),
                status: 'queued',
                progress: 0,
                error: null,
              }
            : item
        )
      );
      return;
    }

    // Uploaded slot replacement: upload new -> update DB row -> delete old storage object
    setPhotoSlots((prev) =>
      prev.map((item) =>
        item.clientId === targetSlot.clientId
          ? { ...item, status: 'uploading', progress: 0, error: null }
          : item
      )
    );

    const res = await replaceAlbumPhoto({
      albumId: editingAlbum.id,
      albumSlug: editingAlbum.slug || form.slug,
      oldPhoto: targetSlot,
      newFile: file,
      imageTitle: targetSlot.image_title || deriveTitleFromFilename(file.name),
      wasCover: targetSlot.isCover,
      onProgress: (pct) => {
        setPhotoSlots((prev) =>
          prev.map((item) =>
            item.clientId === targetSlot.clientId
              ? { ...item, progress: pct }
              : item
          )
        );
      },
    });

    if (!res.ok) {
      setPhotoSlots((prev) =>
        prev.map((item) =>
          item.clientId === targetSlot.clientId
            ? { ...item, status: 'uploaded', progress: 100, error: res.error }
            : item
        )
      );
      pushToast({
        title: 'Replace Failed',
        message: res.error,
        type: 'error',
      });
      return;
    }

    setPhotoSlots((prev) =>
      prev.map((item) =>
        item.clientId === targetSlot.clientId
          ? {
              ...item,
              image_url: res.data.image_url,
              storage_path: res.data.storage_path,
              image_title: res.data.image_title || item.image_title,
              status: 'uploaded',
              progress: 100,
              error: null,
            }
          : item
      )
    );

    if (targetSlot.isCover) {
      setEditingAlbum((prev) =>
        prev
          ? {
              ...prev,
              cover_image: res.data.image_url,
              cover_storage_path: res.data.storage_path,
            }
          : prev
      );
    }

    pushToast({
      title: 'Photo Replaced',
      message: 'New photograph uploaded and linked cleanly.',
    });
  };

  const handleSubmitStudio = async (targetPublish) => {
    if (submittingRef.current) return;

    if (!form.title.trim() || !slugify(form.slug || form.title)) {
      pushToast({
        title: 'Album Title Required',
        message: 'Please enter a valid album title before saving.',
        type: 'error',
      });
      return;
    }

    if (photoSlots.length < MIN_ALBUM_PHOTOS) {
      pushToast({
        title: 'More Photos Needed',
        message: `Please add at least ${MIN_ALBUM_PHOTOS} photos (${photoSlots.length} of ${MIN_ALBUM_PHOTOS} minimum).`,
        type: 'error',
      });
      return;
    }

    if (photoSlots.length > MAX_ALBUM_PHOTOS) {
      pushToast({
        title: 'Photo Limit Exceeded',
        message: `Albums support at most ${MAX_ALBUM_PHOTOS} photos.`,
        type: 'error',
      });
      return;
    }

    if (!configured) {
      pushToast({
        title: 'Supabase Configuration Missing',
        message:
          'Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to upload photos and save albums.',
        type: 'error',
      });
      return;
    }

    submittingRef.current = true;
    setSubmittingAction(targetPublish ? 'publish' : 'draft');
    setSelectionErrors([]);

    try {
      const hasQueuedUploads = photoSlots.some((s) => s.kind === 'queued');

      // Step 1: Create album as Draft or Update existing metadata
      let activeAlbum = editingAlbum;
      if (!activeAlbum) {
        const createRes = await createAdminAlbum({
          ...form,
          is_published: false,
        });
        if (!createRes.ok) {
          pushToast({
            title: 'Could Not Create Album',
            message: createRes.error,
            type: 'error',
          });
          return;
        }
        activeAlbum = createRes.data;
        setEditingAlbum(activeAlbum);
      } else {
        const keepPublishedDuringMetaUpdate =
          Boolean(targetPublish) &&
          Boolean(activeAlbum.is_published) &&
          !hasQueuedUploads;
        const updateRes = await updateAdminAlbum(activeAlbum.id, {
          ...form,
          cover_image: activeAlbum.cover_image,
          cover_storage_path: activeAlbum.cover_storage_path,
          is_published: keepPublishedDuringMetaUpdate,
        });
        if (!updateRes.ok) {
          pushToast({
            title: 'Could Not Update Album',
            message: updateRes.error,
            type: 'error',
          });
          return;
        }
        activeAlbum = updateRes.data;
        setEditingAlbum(activeAlbum);
      }

      // Step 2: Sync titles/order for already-uploaded slots
      const existingUploaded = photoSlots
        .map((slot, index) => ({ slot, index }))
        .filter(({ slot }) => slot.kind === 'uploaded');

      if (existingUploaded.length > 0) {
        const syncRes = await syncAlbumPhotoOrderAndMeta(
          existingUploaded.map(({ slot, index }) => ({
            id: slot.id,
            image_title: slot.image_title,
            display_order: index,
          }))
        );
        if (!syncRes.ok) {
          pushToast({
            title: 'Order Update Failed',
            message: syncRes.error,
            type: 'error',
          });
          return;
        }
      }

      // Step 3: Upload queued/failed files sequentially to `wedding-photos` with genuine progress
      const currentSlots = [...photoSlots];
      let uploadFailedCount = 0;

      for (let i = 0; i < currentSlots.length; i += 1) {
        const slot = currentSlots[i];
        if (slot.kind !== 'queued') continue;

        setPhotoSlots((prev) =>
          prev.map((item) =>
            item.clientId === slot.clientId
              ? { ...item, status: 'uploading', progress: 0, error: null }
              : item
          )
        );

        const uploadRes = await uploadSingleAlbumPhoto({
          albumId: activeAlbum.id,
          albumSlug: activeAlbum.slug,
          file: slot.file,
          imageTitle: slot.image_title,
          aspectRatio: slot.aspect_ratio,
          displayOrder: i,
          onProgress: (pct) => {
            setPhotoSlots((prev) =>
              prev.map((item) =>
                item.clientId === slot.clientId ? { ...item, progress: pct } : item
              )
            );
          },
        });

        if (!uploadRes.ok) {
          uploadFailedCount += 1;
          setPhotoSlots((prev) =>
            prev.map((item) =>
              item.clientId === slot.clientId
                ? { ...item, status: 'error', progress: 0, error: uploadRes.error }
                : item
            )
          );
        } else {
          revokeSlotBlob(slot);
          const uploadedSlot = {
            ...slot,
            kind: 'uploaded',
            id: uploadRes.data.id,
            album_id: activeAlbum.id,
            image_url: uploadRes.data.image_url,
            storage_path: uploadRes.data.storage_path,
            status: 'uploaded',
            progress: 100,
            error: null,
          };
          currentSlots[i] = uploadedSlot;
          setPhotoSlots((prev) =>
            prev.map((item) =>
              item.clientId === slot.clientId ? uploadedSlot : item
            )
          );
        }
      }

      if (uploadFailedCount > 0) {
        pushToast({
          title: 'Some Uploads Failed',
          message: `${uploadFailedCount} photograph(s) failed to upload. Album was kept in Draft so you can retry or replace failed photos.`,
          type: 'error',
        });
        return;
      }

      // Step 4: Set selected cover image
      const coverSlot = currentSlots.find((s) => s.isCover) || currentSlots[0];
      if (coverSlot?.image_url) {
        await setAlbumCoverPhoto({
          albumId: activeAlbum.id,
          photo: coverSlot,
        });
        activeAlbum = {
          ...activeAlbum,
          cover_image: coverSlot.image_url,
          cover_storage_path: coverSlot.storage_path || null,
        };
      }

      // Step 5: Publish if requested
      if (targetPublish) {
        const pubRes = await toggleAlbumPublished(activeAlbum, true);
        if (!pubRes.ok) {
          pushToast({
            title: 'Publish Blocked',
            message: pubRes.error,
            type: 'error',
          });
          return;
        }
        pushToast({
          title: 'Album Published',
          message: `"${activeAlbum.title}" is now live with ${currentSlots.length} photographs.`,
        });
      } else {
        pushToast({
          title: 'Saved as Draft',
          message: `"${activeAlbum.title}" saved as Draft with ${currentSlots.length} photographs.`,
        });
      }

      closeStudio();
    } finally {
      submittingRef.current = false;
      setSubmittingAction(null);
    }
  };

  const handleToggleListPublish = async (album) => {
    const nextState = !album.is_published;
    const res = await toggleAlbumPublished(album, nextState);
    if (!res.ok) {
      pushToast({
        title: nextState ? 'Cannot Publish Yet' : 'Update Failed',
        message: res.error,
        type: 'error',
      });
      return;
    }
    pushToast({
      title: nextState ? 'Album Published' : 'Moved to Draft',
      message: `"${album.title}" is now ${nextState ? 'visible on the website' : 'hidden in Draft'}.`,
    });
    loadData();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteAdminAlbum(deleteTarget.id);
    setDeleting(false);

    if (!res.ok) {
      pushToast({ title: 'Delete Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Album Deleted',
      message: `"${deleteTarget.title}" and its storage photos were removed.`,
    });
    setDeleteTarget(null);
    loadData();
  };

  const readyToPublishCount =
    photoSlots.length >= MIN_ALBUM_PHOTOS &&
    photoSlots.length <= MAX_ALBUM_PHOTOS;

  const isBusy = Boolean(submittingAction);

  return (
    <>
      <PageMeta
        title="Wedding Albums | Admin"
        description="Create, upload, preview, and publish wedding photo albums."
        robots="noindex, nofollow"
      />

      {mode === 'list' ? (
        <>
          <div className="admin-page-head">
            <div>
              <span className="eyebrow">Collections · 5–10 Plates Per Album</span>
              <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
                Wedding Albums
              </h1>
            </div>

            <div className="admin-row-actions">
              <button
                type="button"
                className="btn"
                onClick={() =>
                  setViewMode((v) => (v === 'table' ? 'grid' : 'table'))
                }
              >
                {viewMode === 'table' ? 'Grid View' : 'Table View'}
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={openCreateStudio}
              >
                + Create Wedding Album
              </button>
            </div>
          </div>

          {!configured && (
            <div className="form-status" role="status">
              <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                Supabase credentials are not configured yet. Add{' '}
                <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code>{' '}
                and apply migrations <code>001–006</code> to upload photos to{' '}
                <code>wedding-photos</code> and publish live albums.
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
              placeholder="Search albums by title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search albums"
            />

            <select
              className="field__control"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="field__control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by publication status"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>

            <select
              className="field__control"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort albums"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          {loading ? (
            <div className="editorial-skeleton" style={{ height: '220px' }} />
          ) : filteredAlbums.length === 0 ? (
            <div className="admin-empty-state">
              <h2 className="heading-md">No wedding albums found</h2>
              <p className="body-copy">
                {albums.length === 0
                  ? 'Create a wedding album, upload 5 to 10 photographs, pick a cover photo, and publish directly to the portfolio.'
                  : 'No albums matched the current search or filter criteria.'}
              </p>
              {albums.length === 0 && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={openCreateStudio}
                >
                  + Create First Album
                </button>
              )}
            </div>
          ) : viewMode === 'table' ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Cover</th>
                    <th>Album</th>
                    <th>Category</th>
                    <th>Photos</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlbums.map((album) => {
                    const count = album.imageCount ?? 0;
                    const countReady =
                      count >= MIN_ALBUM_PHOTOS && count <= MAX_ALBUM_PHOTOS;

                    return (
                      <tr key={album.id}>
                        <td>
                          {album.cover_image ? (
                            <img
                              src={album.cover_image}
                              alt={album.title}
                              className="admin-thumb"
                            />
                          ) : (
                            <div className="admin-thumb" />
                          )}
                        </td>
                        <td>
                          <strong
                            style={{ color: 'var(--text-ivory)', fontWeight: 500 }}
                          >
                            {album.title}
                          </strong>
                          {(album.couple_names || album.event_location) && (
                            <div style={{ fontSize: '0.78rem' }}>
                              {[album.couple_names, album.event_location]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          )}
                        </td>
                        <td>{album.category}</td>
                        <td>
                          <span
                            className={`admin-badge ${
                              countReady ? '' : 'admin-badge--gold'
                            }`}
                          >
                            {count} / {MAX_ALBUM_PHOTOS}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`admin-badge ${
                              album.is_published ? 'admin-badge--published' : ''
                            }`}
                          >
                            {album.is_published ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-btn-sm"
                              onClick={() => openEditStudio(album)}
                            >
                              Edit &amp; Photos
                            </button>
                            <button
                              type="button"
                              className="admin-btn-sm"
                              onClick={() =>
                                setPreviewBundle({
                                  album,
                                  photos: (album.photos || []).map((p) => ({
                                    ...p,
                                    isCover: album.cover_image === p.image_url,
                                  })),
                                })
                              }
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              className="admin-btn-sm"
                              onClick={() => handleToggleListPublish(album)}
                            >
                              {album.is_published ? 'Unpublish' : 'Publish'}
                            </button>
                            {album.is_published && (
                              <Link
                                to={`/portfolio/${album.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="admin-btn-sm"
                              >
                                Live ↗
                              </Link>
                            )}
                            <button
                              type="button"
                              className="admin-btn-sm admin-btn-sm--danger"
                              onClick={() => setDeleteTarget(album)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-cards-grid">
              {filteredAlbums.map((album) => (
                <article key={album.id} className="admin-media-card">
                  <div className="admin-media-card__img-wrap">
                    {album.cover_image && (
                      <img src={album.cover_image} alt={album.title} />
                    )}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span className="admin-badge">{album.category}</span>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <span className="admin-badge">
                        {album.imageCount} / {MAX_ALBUM_PHOTOS} Photos
                      </span>
                      <span
                        className={`admin-badge ${
                          album.is_published ? 'admin-badge--published' : ''
                        }`}
                      >
                        {album.is_published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                  </div>
                  <h2 className="heading-md">{album.title}</h2>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="admin-btn-sm"
                      onClick={() => openEditStudio(album)}
                    >
                      Edit &amp; Photos
                    </button>
                    <button
                      type="button"
                      className="admin-btn-sm"
                      onClick={() =>
                        setPreviewBundle({
                          album,
                          photos: (album.photos || []).map((p) => ({
                            ...p,
                            isCover: album.cover_image === p.image_url,
                          })),
                        })
                      }
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      className="admin-btn-sm"
                      onClick={() => handleToggleListPublish(album)}
                    >
                      {album.is_published ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      className="admin-btn-sm admin-btn-sm--danger"
                      onClick={() => setDeleteTarget(album)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Simple Studio Album Create / Edit View */
        <section className="album-studio-panel" aria-label="Album Studio">
          <div className="admin-page-head" style={{ paddingBottom: '1rem' }}>
            <div>
              <span className="eyebrow">
                {editingAlbum ? 'Edit Wedding Album' : 'New Wedding Album'}
              </span>
              <h1 className="heading-lg" style={{ marginTop: '0.35rem' }}>
                {form.title.trim() || 'Create Wedding Album'}
              </h1>
            </div>

            <div className="admin-row-actions">
              <button
                type="button"
                className="btn"
                disabled={isBusy}
                onClick={closeStudio}
              >
                ← Back to Albums
              </button>
            </div>
          </div>

          {!configured && (
            <div className="form-status" role="status">
              <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                Supabase is currently unconfigured in this workspace. You can
                preview how photos and cover selection work locally, and uploads
                to <code>wedding-photos</code> will activate once{' '}
                <code>.env.local</code> is added.
              </p>
            </div>
          )}

          {bucketNotice && (
            <div className="form-status" role="alert">
              <p className="body-copy" style={{ fontSize: '0.88rem', color: 'var(--text-ivory)' }}>
                {bucketNotice}
              </p>
            </div>
          )}

          {/* STEP 1: Album Details */}
          <div className="album-studio-step">
            <span className="eyebrow">Step 1 · Album Details</span>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="studio-alb-title">
                  Album Title *
                </label>
                <input
                  id="studio-alb-title"
                  className="field__control"
                  placeholder="e.g. Royal Courtyard Celebration"
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      title: e.target.value,
                      slug: editingAlbum ? p.slug : slugify(e.target.value),
                    }))
                  }
                  disabled={isBusy}
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="studio-alb-cat">
                  Category
                </label>
                <select
                  id="studio-alb-cat"
                  className="field__control"
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, category: e.target.value }))
                  }
                  disabled={isBusy}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="studio-alb-couple">
                  Couple Names (Optional)
                </label>
                <input
                  id="studio-alb-couple"
                  className="field__control"
                  placeholder="Optional"
                  value={form.couple_names}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, couple_names: e.target.value }))
                  }
                  disabled={isBusy}
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="studio-alb-slug">
                  Website URL Slug
                </label>
                <input
                  id="studio-alb-slug"
                  className="field__control"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, slug: slugify(e.target.value) }))
                  }
                  disabled={isBusy}
                />
              </div>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="studio-alb-date">
                  Wedding Date (Optional)
                </label>
                <input
                  id="studio-alb-date"
                  type="date"
                  className="field__control"
                  value={form.event_date}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, event_date: e.target.value }))
                  }
                  disabled={isBusy}
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="studio-alb-loc">
                  Wedding Location (Optional)
                </label>
                <input
                  id="studio-alb-loc"
                  className="field__control"
                  placeholder="e.g. Charkhi Dadri, Haryana"
                  value={form.event_location}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, event_location: e.target.value }))
                  }
                  disabled={isBusy}
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="studio-alb-desc">
                Short Description (Optional)
              </label>
              <textarea
                id="studio-alb-desc"
                className="field__control field__textarea"
                placeholder="A brief note about the celebration…"
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                disabled={isBusy}
              />
            </div>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) =>
                  setForm((p) => ({ ...p, is_featured: e.target.checked }))
                }
                disabled={isBusy}
              />
              <span>Feature this album on the homepage showcase</span>
            </label>
          </div>

          {/* STEP 2: Upload 5–10 Photographs */}
          <div className="album-studio-step">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <div>
                <span className="eyebrow">Step 2 · Wedding Photographs</span>
                <p
                  className="body-copy"
                  style={{ fontSize: '0.88rem', marginTop: '0.25rem' }}
                >
                  Upload between 5 and 10 photographs (JPG, JPEG, PNG, or WebP ·
                  Maximum image size: 20 MB), then choose one photo as the album
                  cover.
                </p>
              </div>

              <span
                className={`album-limit-pill ${
                  readyToPublishCount
                    ? 'album-limit-pill--ready'
                    : 'album-limit-pill--warn'
                }`}
              >
                {photoSlots.length} / {MAX_ALBUM_PHOTOS} Photos{' '}
                {readyToPublishCount
                  ? '· Ready'
                  : `· Add ${Math.max(0, MIN_ALBUM_PHOTOS - photoSlots.length)} more`}
              </span>
            </div>

            <label
              className={`album-dropzone ${
                dragActive ? 'album-dropzone--active' : ''
              } ${
                photoSlots.length >= MAX_ALBUM_PHOTOS || isBusy
                  ? 'album-dropzone--disabled'
                  : ''
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isBusy && photoSlots.length < MAX_ALBUM_PHOTOS) {
                  setDragActive(true);
                }
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (!isBusy && photoSlots.length < MAX_ALBUM_PHOTOS) {
                  handleAddFiles(e.dataTransfer.files);
                }
              }}
            >
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                multiple
                style={{ display: 'none' }}
                disabled={isBusy || photoSlots.length >= MAX_ALBUM_PHOTOS}
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleAddFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <span className="eyebrow">
                {photoSlots.length >= MAX_ALBUM_PHOTOS
                  ? 'Maximum 10 Photographs Reached'
                  : 'Click to Select or Drag Photos Here'}
              </span>
              <span className="body-copy" style={{ fontSize: '0.84rem' }}>
                {photoSlots.length >= MAX_ALBUM_PHOTOS
                  ? 'Remove or replace an existing photo to change selection.'
                  : `${MAX_ALBUM_PHOTOS - photoSlots.length} slot(s) remaining · JPG, JPEG, PNG, WebP · Maximum image size: 20 MB`}
              </span>
            </label>

            {selectionErrors.length > 0 && (
              <div className="form-status" role="alert">
                {selectionErrors.map((msg, i) => (
                  <p
                    key={i}
                    className="body-copy"
                    style={{ fontSize: '0.86rem', margin: '0.15rem 0' }}
                  >
                    {msg}
                  </p>
                ))}
              </div>
            )}

            <input
              ref={replaceInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={handleReplaceFileChosen}
            />

            {photoSlots.length > 0 && (
              <div className="album-slots-grid">
                {photoSlots.map((slot, index) => (
                  <article
                    key={slot.clientId}
                    className={`album-slot-card ${
                      slot.isCover ? 'album-slot-card--cover' : ''
                    } ${slot.status === 'error' || slot.error ? 'album-slot-card--error' : ''}`}
                  >
                    <div className="album-slot-card__media">
                      <img
                        src={slot.image_url || slot.previewUrl}
                        alt={slot.image_title || `Album photo ${index + 1}`}
                      />
                      {slot.isCover && (
                        <span className="album-slot__cover-tag">Cover Photo</span>
                      )}
                      <span className="album-slot__index-tag">
                        #{String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    {slot.status === 'uploading' && (
                      <div>
                        <div className="album-progress-track">
                          <div
                            className="album-progress-fill"
                            style={{ width: `${slot.progress}%` }}
                          />
                        </div>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            color: 'var(--accent-champagne)',
                          }}
                        >
                          Uploading to wedding-photos… {slot.progress}%
                        </span>
                      </div>
                    )}

                    {slot.error && (
                      <p
                        className="body-copy"
                        style={{ fontSize: '0.78rem', color: '#f2a0a0' }}
                      >
                        {slot.error}
                      </p>
                    )}

                    <input
                      type="text"
                      className="field__control"
                      style={{ minHeight: '36px', padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
                      placeholder={`Plate ${index + 1} title (optional)`}
                      value={slot.image_title}
                      disabled={isBusy || slot.status === 'uploading'}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPhotoSlots((prev) =>
                          prev.map((item) =>
                            item.clientId === slot.clientId
                              ? { ...item, image_title: val }
                              : item
                          )
                        );
                      }}
                      aria-label={`Title for photo ${index + 1}`}
                    />

                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className={`admin-btn-sm ${
                          slot.isCover ? 'admin-badge--gold' : ''
                        }`}
                        disabled={isBusy || slot.status === 'uploading'}
                        onClick={() => handleSetCover(slot)}
                      >
                        {slot.isCover ? 'Selected Cover' : 'Set as Cover'}
                      </button>

                      <button
                        type="button"
                        className="admin-btn-sm"
                        disabled={isBusy || slot.status === 'uploading'}
                        onClick={() => triggerReplacePicker(slot)}
                      >
                        Replace
                      </button>

                      <button
                        type="button"
                        className="admin-btn-sm"
                        disabled={index === 0 || isBusy || slot.status === 'uploading'}
                        onClick={() => handleMoveSlot(index, -1)}
                        aria-label={`Move photo ${index + 1} left`}
                      >
                        ←
                      </button>

                      <button
                        type="button"
                        className="admin-btn-sm"
                        disabled={
                          index === photoSlots.length - 1 ||
                          isBusy ||
                          slot.status === 'uploading'
                        }
                        onClick={() => handleMoveSlot(index, 1)}
                        aria-label={`Move photo ${index + 1} right`}
                      >
                        →
                      </button>

                      <button
                        type="button"
                        className="admin-btn-sm admin-btn-sm--danger"
                        disabled={isBusy || slot.status === 'uploading'}
                        onClick={() => handleRequestRemoveSlot(slot)}
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* STEP 3: Preview, Save Draft, or Publish */}
          <div className="album-studio-step">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div>
                <span className="eyebrow">Step 3 · Review &amp; Save</span>
                <p
                  className="body-copy"
                  style={{ fontSize: '0.86rem', marginTop: '0.2rem' }}
                >
                  Preview your wedding album before publishing it live to the
                  public portfolio.
                </p>
              </div>

              <div className="admin-auth-actions">
                <button
                  type="button"
                  className="btn"
                  disabled={isBusy || photoSlots.length === 0}
                  onClick={() =>
                    setPreviewBundle({
                      album: {
                        ...form,
                        is_published: Boolean(editingAlbum?.is_published),
                        cover_image: editingAlbum?.cover_image || null,
                      },
                      photos: photoSlots,
                      fromStudio: true,
                    })
                  }
                >
                  Preview Before Publishing
                </button>

                <button
                  type="button"
                  className="btn"
                  disabled={isBusy}
                  onClick={() => handleSubmitStudio(false)}
                >
                  {submittingAction === 'draft'
                    ? 'Uploading & Saving Draft…'
                    : editingAlbum?.is_published
                      ? 'Unpublish to Draft'
                      : 'Save as Draft'}
                </button>

                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={isBusy}
                  onClick={() => handleSubmitStudio(true)}
                >
                  {submittingAction === 'publish'
                    ? 'Uploading & Publishing…'
                    : editingAlbum?.is_published
                      ? 'Save & Keep Published'
                      : 'Publish Album'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <AlbumPreviewModal
        open={Boolean(previewBundle)}
        album={previewBundle?.album}
        photos={previewBundle?.photos || []}
        canPublish={readyToPublishCount && configured}
        publishing={submittingAction === 'publish'}
        onClose={() => setPreviewBundle(null)}
        onPublish={
          previewBundle?.fromStudio
            ? () => {
                setPreviewBundle(null);
                handleSubmitStudio(true);
              }
            : previewBundle?.album?.id && !previewBundle?.album?.is_published
              ? () => {
                  const target = previewBundle.album;
                  setPreviewBundle(null);
                  handleToggleListPublish(target);
                }
              : undefined
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Wedding Album"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}" and remove all uploaded photographs from Supabase Storage?`}
        confirmLabel="Delete Album"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(removeUploadedTarget)}
        title="Delete Uploaded Photograph"
        message={
          editingAlbum?.is_published &&
          photoSlots.filter((s) => s.kind === 'uploaded').length <= MIN_ALBUM_PHOTOS
            ? `Removing this photograph drops the album below ${MIN_ALBUM_PHOTOS} photos and will revert it to Draft until you add another photo. Permanently delete from storage?`
            : 'Are you sure you want to permanently delete this photograph from the album and Supabase Storage?'
        }
        confirmLabel="Delete Photograph"
        destructive
        onConfirm={() => {
          const target = removeUploadedTarget;
          setRemoveUploadedTarget(null);
          executeRemoveSlot(target);
        }}
        onCancel={() => setRemoveUploadedTarget(null)}
      />
    </>
  );
}
