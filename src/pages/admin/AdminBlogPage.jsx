import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BLOG_CATEGORIES } from '../../config/blogCategories.js';
import { STUDIO_INFO } from '../../config/studio.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatBlogDate } from '../../lib/blogContent.js';
import {
  bulkReorderBlogImages,
  createAdminBlogCategory,
  deleteAdminBlogPost,
  deleteBlogImage,
  listAdminBlogCategories,
  listAdminBlogs,
  saveAdminBlogPost,
  syncDefaultBlogCategories,
  toggleBlogPublished,
  updateBlogImageMetadata,
  uploadBlogImage,
} from '../../services/admin/adminBlogService.js';
import { slugify } from '../../services/admin/adminDashboardService.js';
import {
  BUCKET_RULES,
  STORAGE_BUCKETS,
  validateMediaFile,
} from '../../services/storageService.js';
import BlogRichEditor from '../../components/admin/BlogRichEditor.jsx';
import CmsImageField from '../../components/admin/CmsImageField.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

const EMPTY_BLOG_FORM = {
  title: '',
  slug: '',
  excerpt: '',
  content_html: '<p>Begin telling your photography story here…</p>',
  category: BLOG_CATEGORIES[0],
  tags: '',
  author_name: 'Sanjay',
  cover_image_url: '',
  cover_storage_path: '',
  cover_image_alt: '',
  seo_title: '',
  meta_description: '',
  focus_keyword: '',
  og_title: '',
  og_description: '',
  og_image_url: '',
  canonical_url: '',
};

function makeQueueId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `bq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function AdminBlogPage() {
  const { pushToast } = useToast();
  const { status: authStatus, isAuthorizedAdmin } = useAuth();

  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // List filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');

  // Editor state ('list' | 'editor')
  const [mode, setMode] = useState('list');
  const [editingPost, setEditingPost] = useState(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [form, setForm] = useState(EMPTY_BLOG_FORM);
  const [blogImages, setBlogImages] = useState([]);
  const [uploadQueue, setUploadQueue] = useState([]);
  const [selectionErrors, setSelectionErrors] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [savingAction, setSavingAction] = useState(null); // null | 'draft' | 'publish'

  // Category modal & delete modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteImgTarget, setDeleteImgTarget] = useState(null);

  const editorRef = useRef(null);
  const multiFileInputRef = useRef(null);
  const blobUrlsRef = useRef(new Set());
  const sessionReady = authStatus !== 'loading' && isAuthorizedAdmin;
  const maxImgLabel =
    BUCKET_RULES[STORAGE_BUCKETS.WEDDING_PHOTOS]?.maxLabel || '20 MB';

  const revokeQueueBlobs = useCallback(() => {
    blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current.clear();
  }, []);

  useEffect(() => () => revokeQueueBlobs(), [revokeQueueBlobs]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [blogsRes, catsRes] = await Promise.all([
      listAdminBlogs(),
      listAdminBlogCategories(),
    ]);
    setConfigured(blogsRes.configured);
    setTableMissing(Boolean(blogsRes.tableMissing || catsRes.tableMissing));
    setBlogs(blogsRes.data || []);
    setCategories(catsRes.data || []);
    setError(blogsRes.error || catsRes.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categoryOptions = useMemo(() => {
    const dbNames = (categories || [])
      .filter((c) => c.is_active)
      .map((c) => c.name);
    if (dbNames.length === 0) return BLOG_CATEGORIES;
    return Array.from(new Set([...dbNames, ...BLOG_CATEGORIES]));
  }, [categories]);

  const filteredBlogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs.filter((post) => {
      if (q) {
        const hit =
          (post.title || '').toLowerCase().includes(q) ||
          (post.excerpt || '').toLowerCase().includes(q) ||
          (post.focus_keyword || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (categoryFilter !== 'All' && post.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === 'published' && !post.is_published) return false;
      if (statusFilter === 'draft' && post.is_published) return false;
      return true;
    });
  }, [blogs, search, categoryFilter, statusFilter]);

  const openNewArticle = () => {
    revokeQueueBlobs();
    setEditingPost(null);
    setSlugLocked(false);
    setForm({
      ...EMPTY_BLOG_FORM,
      category: categoryOptions[0] || BLOG_CATEGORIES[0],
    });
    setBlogImages([]);
    setUploadQueue([]);
    setSelectionErrors([]);
    setMode('editor');
  };

  const openEditArticle = (post) => {
    revokeQueueBlobs();
    setEditingPost(post);
    setSlugLocked(true);
    setForm({
      title: post.title || '',
      slug: post.slug || '',
      excerpt: post.excerpt || '',
      content_html: post.content_html || '<p></p>',
      category: post.category || BLOG_CATEGORIES[0],
      tags: Array.isArray(post.tags) ? post.tags.join(', ') : '',
      author_name: post.author_name || 'Sanjay',
      cover_image_url: post.cover_image_url || '',
      cover_storage_path: post.cover_storage_path || '',
      cover_image_alt: post.cover_image_alt || '',
      seo_title: post.seo_title || '',
      meta_description: post.meta_description || '',
      focus_keyword: post.focus_keyword || '',
      og_title: post.og_title || '',
      og_description: post.og_description || '',
      og_image_url: post.og_image_url || '',
      canonical_url: post.canonical_url || '',
    });
    setBlogImages(post.images || []);
    setUploadQueue([]);
    setSelectionErrors([]);
    setMode('editor');
  };

  const findCategoryId = (name) => {
    const found = (categories || []).find((c) => c.name === name);
    return found?.id || null;
  };

  const handleSavePost = async (publish) => {
    setSavingAction(publish ? 'publish' : 'draft');
    const res = await saveAdminBlogPost({
      id: editingPost?.id || null,
      payload: {
        ...form,
        category_id: findCategoryId(form.category),
      },
      publish,
    });
    setSavingAction(null);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return null;
    }

    setEditingPost(res.data);
    setSlugLocked(true);
    setBlogImages(res.data.images || blogImages);
    pushToast({
      title: publish ? 'Article Published' : 'Draft Saved',
      message: publish
        ? `"${res.data.title}" is now live at /blog/${res.data.slug}.`
        : `"${res.data.title}" saved as Draft.`,
    });
    loadData();
    return res.data;
  };

  const handleQueueFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const errs = [];
    const items = [];
    files.forEach((file) => {
      const check = validateMediaFile(file, STORAGE_BUCKETS.WEDDING_PHOTOS);
      if (!check.valid) {
        errs.push(check.error);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      blobUrlsRef.current.add(previewUrl);
      items.push({
        queueId: makeQueueId(),
        file,
        previewUrl,
        alt_text: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim(),
        caption: '',
        progress: 0,
        status: 'pending',
        error: null,
      });
    });

    setSelectionErrors(errs);
    if (items.length > 0) {
      setUploadQueue((prev) => [...prev, ...items]);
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

  const handleUploadQueuedImages = async () => {
    if (!sessionReady || uploadQueue.length === 0) return;

    setUploadingImages(true);

    // Ensure parent blog post exists as draft before uploading multiple images
    let activePost = editingPost;
    if (!activePost?.id) {
      if (!form.title?.trim() || form.title.trim().length < 2) {
        setUploadingImages(false);
        pushToast({
          title: 'Title Needed First',
          message: 'Enter an article title before uploading images to this post.',
          type: 'error',
        });
        return;
      }
      const draftRes = await saveAdminBlogPost({
        id: null,
        payload: {
          ...form,
          category_id: findCategoryId(form.category),
        },
        publish: false,
      });
      if (!draftRes.ok || !draftRes.data) {
        setUploadingImages(false);
        pushToast({ title: 'Draft Save Failed', message: draftRes.error, type: 'error' });
        return;
      }
      activePost = draftRes.data;
      setEditingPost(activePost);
      setSlugLocked(true);
    }

    const baseOrder = blogImages.reduce(
      (max, img) => Math.max(max, Number(img.display_order) || 0),
      0
    );

    const pending = uploadQueue.filter((q) => q.status !== 'done');
    const uploadedRows = [];
    let firstErr = null;

    for (let i = 0; i < pending.length; i += 1) {
      const item = pending[i];
      setUploadQueue((prev) =>
        prev.map((q) =>
          q.queueId === item.queueId
            ? { ...q, status: 'uploading', progress: 5, error: null }
            : q
        )
      );

      const upRes = await uploadBlogImage({
        blogId: activePost.id,
        blogSlug: activePost.slug || form.slug,
        file: item.file,
        altText: item.alt_text,
        caption: item.caption,
        displayOrder: baseOrder + i + 1,
        onProgress: (pct) => {
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.queueId === item.queueId ? { ...q, progress: pct } : q
            )
          );
        },
      });

      if (!upRes.ok) {
        firstErr = firstErr || upRes.error;
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.queueId === item.queueId
              ? { ...q, status: 'error', progress: 0, error: upRes.error }
              : q
          )
        );
      } else {
        uploadedRows.push(upRes.data);
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.queueId === item.queueId
              ? { ...q, status: 'done', progress: 100 }
              : q
          )
        );
      }
    }

    setUploadingImages(false);

    if (uploadedRows.length > 0) {
      setBlogImages((prev) => [...prev, ...uploadedRows]);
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
      pushToast({
        title: 'Images Uploaded',
        message: `${uploadedRows.length} image(s) added to this blog article.`,
      });
      loadData();
    }

    if (firstErr) {
      pushToast({ title: 'Upload Notice', message: firstErr, type: 'error' });
    }
  };

  const handleMoveImage = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= blogImages.length) return;

    const reordered = [...blogImages];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    const normalized = reordered.map((item, idx) => ({
      ...item,
      display_order: idx + 1,
    }));
    setBlogImages(normalized);

    const res = await bulkReorderBlogImages(
      normalized.map((item) => ({ id: item.id, display_order: item.display_order }))
    );
    if (!res.ok) {
      pushToast({ title: 'Reorder Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({ title: 'Image Order Saved', message: 'Article image order updated.' });
  };

  const handleSaveImageMeta = async (img) => {
    const res = await updateBlogImageMetadata(img.id, {
      alt_text: img.alt_text,
      caption: img.caption,
      display_order: img.display_order,
    });
    if (!res.ok) {
      pushToast({ title: 'Update Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({ title: 'Image Details Saved', message: 'Alt text and caption updated.' });
  };

  const handleDeleteImage = async () => {
    if (!deleteImgTarget) return;
    const res = await deleteBlogImage(deleteImgTarget);
    setDeleteImgTarget(null);
    if (!res.ok) {
      pushToast({ title: 'Delete Failed', message: res.error, type: 'error' });
      return;
    }
    setBlogImages((prev) => prev.filter((i) => i.id !== deleteImgTarget.id));
    pushToast({
      title: 'Image Removed',
      message: 'Removed from blog post and Supabase Storage.',
    });
    loadData();
  };

  const handleTogglePublish = async (post) => {
    const nextPub = !post.is_published;
    const res = await toggleBlogPublished(post, nextPub);
    if (!res.ok) {
      pushToast({ title: 'Update Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: nextPub ? 'Published' : 'Unpublished',
      message: nextPub
        ? `"${post.title}" is now visible on /blog.`
        : `"${post.title}" moved back to Drafts.`,
    });
    loadData();
  };

  const handleDeletePost = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteAdminBlogPost(deleteTarget);
    setDeleting(false);
    if (!res.ok) {
      pushToast({ title: 'Delete Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: 'Article Deleted',
      message: `"${deleteTarget.title}" removed permanently.`,
    });
    setDeleteTarget(null);
    if (editingPost?.id === deleteTarget.id) {
      setMode('list');
      setEditingPost(null);
    }
    loadData();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCreatingCat(true);
    const res = await createAdminBlogCategory({ name: newCatName });
    setCreatingCat(false);
    if (!res.ok) {
      pushToast({ title: 'Category Failed', message: res.error, type: 'error' });
      return;
    }
    setNewCatName('');
    pushToast({ title: 'Category Created', message: `"${res.data.name}" added.` });
    loadData();
  };

  const handleCopyBlogSitemap = async () => {
    const baseUrl = STUDIO_INFO.siteUrl.replace(/\/$/, '');
    const published = blogs.filter((b) => b.is_published);
    const xml = published
      .map(
        (b) =>
          `  <url>\n    <loc>${baseUrl}/blog/${b.slug}</loc>\n    <lastmod>${new Date(
            b.updated_at || b.published_at || Date.now()
          )
            .toISOString()
            .slice(0, 10)}</lastmod>\n    <priority>0.8</priority>\n  </url>`
      )
      .join('\n');

    try {
      await navigator.clipboard.writeText(xml || '<!-- No published blog posts yet -->');
      pushToast({
        title: 'Sitemap Entries Copied',
        message: `Copied XML <url> entries for ${published.length} published article(s).`,
      });
    } catch {
      pushToast({
        title: 'Copy Unavailable',
        message: 'Clipboard permission unavailable in this browser.',
        type: 'error',
      });
    }
  };

  const openArticlePreview = () => {
    const slug = editingPost?.slug || form.slug;
    if (!slug) return;
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
    window.open(
      `${base}/blog/${slug}?cms_preview=1`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <>
      <PageMeta
        title="Blog Management | Admin"
        description="Write, format, illustrate, optimize SEO, and publish blog articles."
        robots="noindex, nofollow"
      />

      {mode === 'list' ? (
        <>
          <div className="admin-page-head">
            <div>
              <span className="eyebrow">Studio Journal</span>
              <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
                Blog Management
              </h1>
            </div>
            <div className="admin-row-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setCatModalOpen(true)}
                disabled={tableMissing}
              >
                Blog Categories
              </button>
              <button
                type="button"
                className="btn"
                onClick={handleCopyBlogSitemap}
                disabled={blogs.filter((b) => b.is_published).length === 0}
              >
                Copy Sitemap XML
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={openNewArticle}
                disabled={!configured}
              >
                + New Blog Article
              </button>
            </div>
          </div>

          {tableMissing && (
            <div className="form-status" role="alert">
              <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                <strong>One-time database migration required:</strong> Run{' '}
                <code>supabase/migrations/010_blog_management_system.sql</code>{' '}
                in Supabase Dashboard → SQL Editor to create <code>blog_posts</code>,{' '}
                <code>blog_categories</code>, and <code>blog_images</code>.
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
              placeholder="Search articles by title, excerpt, or keyword…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search blog articles"
            />
            <select
              className="field__control"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by blog category"
            >
              <option value="All">All Categories</option>
              {categoryOptions.map((cat) => (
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
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>
          </div>

          {loading ? (
            <div className="editorial-skeleton" style={{ height: '240px' }} />
          ) : filteredBlogs.length === 0 ? (
            <div className="admin-empty-state">
              <h2 className="heading-md">No blog articles yet</h2>
              <p className="body-copy">
                Create your first wedding story, photography guide, or studio
                insight to attract organic visitors from search engines.
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={openNewArticle}
                disabled={!configured}
              >
                Write First Article
              </button>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Category</th>
                    <th>Images</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBlogs.map((post) => (
                    <tr key={post.id}>
                      <td>
                        <div className="admin-thumb-row">
                          {post.cover_image_url && (
                            <img
                              src={post.cover_image_url}
                              alt=""
                              className="admin-thumb"
                            />
                          )}
                          <div>
                            <strong
                              style={{ color: 'var(--text-ivory)', fontWeight: 500 }}
                            >
                              {post.title}
                            </strong>
                            <div style={{ fontSize: '0.75rem' }}>
                              /blog/{post.slug}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{post.category}</td>
                      <td>{(post.images || []).length} image(s)</td>
                      <td>
                        <span
                          className={`admin-badge ${
                            post.is_published ? 'admin-badge--published' : ''
                          }`}
                        >
                          {post.is_published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td>{formatBlogDate(post.updated_at || post.created_at)}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-btn-sm"
                            onClick={() => openEditArticle(post)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="admin-btn-sm"
                            onClick={() => {
                              const base = (
                                import.meta.env?.BASE_URL || '/'
                              ).replace(/\/+$/, '');
                              window.open(
                                `${base}/blog/${post.slug}${
                                  post.is_published ? '' : '?cms_preview=1'
                                }`,
                                '_blank',
                                'noopener,noreferrer'
                              );
                            }}
                          >
                            Preview ↗
                          </button>
                          <button
                            type="button"
                            className="admin-btn-sm"
                            onClick={() => handleTogglePublish(post)}
                          >
                            {post.is_published ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn-sm admin-btn-sm--danger"
                            onClick={() => setDeleteTarget(post)}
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
        </>
      ) : (
        /* Blog Article Editor View */
        <div style={{ display: 'grid', gap: '1.75rem' }}>
          <div className="admin-page-head">
            <div>
              <button
                type="button"
                className="album-back-link"
                style={{
                  background: 'none',
                  border: 0,
                  padding: 0,
                  marginBottom: '0.5rem',
                  cursor: 'pointer',
                }}
                onClick={() => setMode('list')}
              >
                ← Back to Blog List
              </button>
              <h1 className="heading-lg">
                {editingPost ? `Edit: ${editingPost.title}` : 'New Blog Article'}
              </h1>
            </div>

            <div className="admin-row-actions">
              {(editingPost?.slug || form.slug) && editingPost?.id && (
                <button type="button" className="btn" onClick={openArticlePreview}>
                  Live Preview ↗
                </button>
              )}
              <button
                type="button"
                className="btn"
                disabled={Boolean(savingAction) || !sessionReady}
                onClick={() => handleSavePost(false)}
              >
                {savingAction === 'draft' ? 'Saving Draft…' : 'Save Draft'}
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={Boolean(savingAction) || !sessionReady}
                onClick={() => handleSavePost(true)}
              >
                {savingAction === 'publish' ? 'Publishing…' : 'Publish Article'}
              </button>
            </div>
          </div>

          {/* 1. Core Article Details */}
          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2 className="heading-md">1 · Article Details &amp; Cover</h2>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="blog-title">
                  Article Title *
                </label>
                <input
                  id="blog-title"
                  className="field__control"
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: slugLocked ? prev.slug : slugify(nextTitle),
                    }));
                  }}
                  placeholder="e.g. Planning Natural Light Bridal Portraits"
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="blog-slug">
                  URL Slug (/blog/...)
                </label>
                <input
                  id="blog-slug"
                  className="field__control"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }));
                  }}
                  placeholder="natural-light-bridal-portraits"
                />
              </div>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="blog-category">
                  Category
                </label>
                <select
                  id="blog-category"
                  className="field__control"
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="blog-author">
                  Author Name
                </label>
                <input
                  id="blog-author"
                  className="field__control"
                  value={form.author_name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, author_name: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="blog-tags">
                Tags (comma-separated)
              </label>
              <input
                id="blog-tags"
                className="field__control"
                value={form.tags}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, tags: e.target.value }))
                }
                placeholder="Wedding Photography, Charkhi Dadri, Bridal Portraits"
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="blog-excerpt">
                Short Description / Excerpt
              </label>
              <textarea
                id="blog-excerpt"
                className="field__control field__textarea"
                value={form.excerpt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                }
                placeholder="Two to three sentences summarizing this article for the Blog listing card."
              />
            </div>

            <CmsImageField
              id="blog-cover-url"
              label="Featured Cover Image"
              value={form.cover_image_url}
              bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
              folder={`blog-covers-${form.slug || 'draft'}`}
              onChange={(url) =>
                setForm((prev) => ({ ...prev, cover_image_url: url }))
              }
            />

            <div className="field">
              <label className="field__label" htmlFor="blog-cover-alt">
                Cover Image Alt Text (SEO &amp; Accessibility)
              </label>
              <input
                id="blog-cover-alt"
                className="field__control"
                value={form.cover_image_alt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, cover_image_alt: e.target.value }))
                }
                placeholder="Describe what appears in the featured cover photo"
              />
            </div>
          </section>

          {/* 2. Unlimited Multi-Image Upload & Placement */}
          <section className="album-studio-panel">
            <div>
              <span className="eyebrow">2 · Article Images (Unlimited)</span>
              <h2 className="heading-md" style={{ marginTop: '0.35rem' }}>
                Upload &amp; Place Photographs Between Paragraphs
              </h2>
              <p className="body-copy" style={{ fontSize: '0.86rem', marginTop: '0.35rem' }}>
                Upload 1, 2, 4, or 10+ images directly into Supabase Storage. Add alt
                text and captions, reorder them, set as cover, or insert any photograph
                directly between paragraphs below.
              </p>
            </div>

            <input
              ref={multiFileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                handleQueueFiles(e.target.files);
                e.target.value = '';
              }}
              style={{ display: 'none' }}
            />

            <div
              role="button"
              tabIndex={0}
              className={`album-dropzone ${
                !sessionReady || uploadingImages ? 'album-dropzone--disabled' : ''
              }`}
              onClick={() => {
                if (!sessionReady || uploadingImages) return;
                multiFileInputRef.current?.click();
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && sessionReady && !uploadingImages) {
                  e.preventDefault();
                  multiFileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!sessionReady || uploadingImages) return;
                handleQueueFiles(e.dataTransfer?.files);
              }}
            >
              <span className="eyebrow">Select One or Multiple Photographs</span>
              <p className="body-copy" style={{ fontSize: '0.84rem', margin: 0 }}>
                JPG, JPEG, PNG, WebP · Maximum image size: {maxImgLabel} per image · No image count limit
              </p>
              <span className="btn">Choose Blog Images</span>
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
                    gap: '0.75rem',
                  }}
                >
                  <span className="admin-badge admin-badge--gold">
                    {uploadQueue.length} Image(s) Queued for Upload
                  </span>
                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={uploadingImages || !sessionReady}
                    onClick={handleUploadQueuedImages}
                  >
                    {uploadingImages
                      ? 'Uploading Images…'
                      : `Upload ${uploadQueue.length} Image(s) to Article`}
                  </button>
                </div>

                <div className="album-slots-grid">
                  {uploadQueue.map((item, idx) => (
                    <article key={item.queueId} className="album-slot-card">
                      <div className="album-slot-card__media">
                        <img src={item.previewUrl} alt={item.alt_text || 'Preview'} />
                        <span className="album-slot__index-tag">Queue #{idx + 1}</span>
                      </div>

                      {item.status === 'uploading' && (
                        <div className="album-progress-track">
                          <div
                            className="album-progress-fill"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      )}

                      {item.error && (
                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#e59898' }}>
                          {item.error}
                        </p>
                      )}

                      <input
                        className="field__control"
                        placeholder="Alt text"
                        value={item.alt_text}
                        disabled={uploadingImages}
                        onChange={(e) =>
                          setUploadQueue((prev) =>
                            prev.map((q) =>
                              q.queueId === item.queueId
                                ? { ...q, alt_text: e.target.value }
                                : q
                            )
                          )
                        }
                      />
                      <input
                        className="field__control"
                        placeholder="Caption (optional)"
                        value={item.caption}
                        disabled={uploadingImages}
                        onChange={(e) =>
                          setUploadQueue((prev) =>
                            prev.map((q) =>
                              q.queueId === item.queueId
                                ? { ...q, caption: e.target.value }
                                : q
                            )
                          )
                        }
                      />
                      <button
                        type="button"
                        className="admin-btn-sm admin-btn-sm--danger"
                        disabled={uploadingImages}
                        onClick={() => removeQueueItem(item.queueId)}
                      >
                        Remove
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {blogImages.length > 0 && (
              <div style={{ display: 'grid', gap: '1rem' }}>
                <span className="eyebrow">
                  Uploaded Article Images ({blogImages.length})
                </span>
                <div className="album-slots-grid">
                  {blogImages.map((img, idx) => (
                    <article key={img.id} className="album-slot-card">
                      <div className="album-slot-card__media">
                        <img src={img.image_url} alt={img.alt_text || 'Blog photo'} />
                        <span className="album-slot__index-tag">#{idx + 1}</span>
                      </div>

                      <div className="field">
                        <label className="field__label">Alt Text</label>
                        <input
                          className="field__control"
                          value={img.alt_text || ''}
                          onChange={(e) =>
                            setBlogImages((prev) =>
                              prev.map((row) =>
                                row.id === img.id
                                  ? { ...row, alt_text: e.target.value }
                                  : row
                              )
                            )
                          }
                        />
                      </div>

                      <div className="field">
                        <label className="field__label">Caption</label>
                        <input
                          className="field__control"
                          value={img.caption || ''}
                          onChange={(e) =>
                            setBlogImages((prev) =>
                              prev.map((row) =>
                                row.id === img.id
                                  ? { ...row, caption: e.target.value }
                                  : row
                              )
                            )
                          }
                        />
                      </div>

                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn-sm"
                          onClick={() =>
                            editorRef.current?.insertFigure({
                              id: img.id,
                              src: img.image_url,
                              alt: img.alt_text,
                              caption: img.caption,
                            })
                          }
                        >
                          + Insert Between Paragraphs
                        </button>
                        <button
                          type="button"
                          className="admin-btn-sm"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              cover_image_url: img.image_url,
                              cover_image_alt: prev.cover_image_alt || img.alt_text || '',
                            }))
                          }
                        >
                          Use as Cover
                        </button>
                        <button
                          type="button"
                          className="admin-btn-sm"
                          onClick={() => handleSaveImageMeta(img)}
                        >
                          Save Info
                        </button>
                        <button
                          type="button"
                          className="admin-btn-sm"
                          disabled={idx === 0}
                          onClick={() => handleMoveImage(idx, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="admin-btn-sm"
                          disabled={idx === blogImages.length - 1}
                          onClick={() => handleMoveImage(idx, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="admin-btn-sm admin-btn-sm--danger"
                          onClick={() => setDeleteImgTarget(img)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 3. Rich Text Content Editor */}
          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2 className="heading-md">3 · Article Body &amp; Rich Formatting</h2>
            </div>
            <p className="body-copy" style={{ fontSize: '0.86rem' }}>
              Place your cursor between paragraphs and click{' '}
              <strong>+ Insert Between Paragraphs</strong> on any uploaded image above
              to embed it right inside your story.
            </p>
            <BlogRichEditor
              ref={editorRef}
              value={form.content_html}
              onChange={(html) => setForm((prev) => ({ ...prev, content_html: html }))}
              disabled={!sessionReady}
            />
          </section>

          {/* 4. Individual SEO & Open Graph */}
          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2 className="heading-md">4 · Search Engine &amp; Social SEO</h2>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="blog-seo-title">
                  SEO Title
                </label>
                <input
                  id="blog-seo-title"
                  className="field__control"
                  value={form.seo_title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, seo_title: e.target.value }))
                  }
                  placeholder="Optional custom Google Search title"
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="blog-focus-kw">
                  Focus Keyword
                </label>
                <input
                  id="blog-focus-kw"
                  className="field__control"
                  value={form.focus_keyword}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, focus_keyword: e.target.value }))
                  }
                  placeholder="e.g. bridal portrait lighting tips"
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="blog-meta-desc">
                Meta Description
              </label>
              <textarea
                id="blog-meta-desc"
                className="field__control field__textarea"
                value={form.meta_description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, meta_description: e.target.value }))
                }
                placeholder="140–160 characters summarizing this article for search results."
              />
            </div>

            <div className="form-row-two">
              <div className="field">
                <label className="field__label" htmlFor="blog-og-title">
                  Open Graph Title
                </label>
                <input
                  id="blog-og-title"
                  className="field__control"
                  value={form.og_title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, og_title: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="blog-canonical">
                  Canonical URL (Optional)
                </label>
                <input
                  id="blog-canonical"
                  className="field__control"
                  value={form.canonical_url}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, canonical_url: e.target.value }))
                  }
                  placeholder="Defaults to article URL"
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="blog-og-desc">
                Open Graph Description
              </label>
              <input
                id="blog-og-desc"
                className="field__control"
                value={form.og_description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, og_description: e.target.value }))
                }
              />
            </div>

            <CmsImageField
              id="blog-og-img"
              label="Social Sharing Image (OG Image)"
              value={form.og_image_url}
              bucket={STORAGE_BUCKETS.WEDDING_PHOTOS}
              folder={`blog-og-${form.slug || 'draft'}`}
              onChange={(url) =>
                setForm((prev) => ({ ...prev, og_image_url: url }))
              }
            />
          </section>
        </div>
      )}

      {/* Blog Categories Modal */}
      {catModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel" style={{ maxWidth: '560px' }}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">Blog Taxonomy</span>
                <h2 className="heading-md" style={{ marginTop: '0.35rem' }}>
                  Manage Blog Categories
                </h2>
              </div>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setCatModalOpen(false)}
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleCreateCategory}
              style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}
            >
              <input
                className="field__control"
                style={{ flex: 1, minWidth: '200px' }}
                placeholder="New blog category name…"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn--primary"
                disabled={creatingCat}
              >
                {creatingCat ? 'Adding…' : 'Add Category'}
              </button>
            </form>

            <div style={{ display: 'grid', gap: '0.5rem', maxHeight: '280px', overflowY: 'auto' }}>
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.6rem 0.85rem',
                    border: '1px solid var(--border-dark)',
                    backgroundColor: 'var(--bg-obsidian)',
                  }}
                >
                  <span>{cat.name}</span>
                  <span className="admin-badge admin-badge--published">
                    {cat.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  const res = await syncDefaultBlogCategories();
                  if (res.ok) {
                    pushToast({
                      title: 'Synced',
                      message: 'All 9 default blog categories verified.',
                    });
                    loadData();
                  }
                }}
              >
                Sync 9 Default Blog Categories
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Blog Article"
        message={`Permanently delete "${deleteTarget?.title}" and its uploaded article images from Supabase?`}
        confirmLabel="Delete Article"
        destructive
        busy={deleting}
        onConfirm={handleDeletePost}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteImgTarget)}
        title="Remove Blog Image"
        message="Remove this image from the article and Supabase Storage?"
        confirmLabel="Remove Image"
        destructive
        onConfirm={handleDeleteImage}
        onCancel={() => setDeleteImgTarget(null)}
      />
    </>
  );
}
