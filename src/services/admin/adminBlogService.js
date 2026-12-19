import { BLOG_CATEGORY_DEFINITIONS } from '../../config/blogCategories.js';
import { normalizeBlogTags, sanitizeBlogHtml } from '../../lib/blogContent.js';
import { clearPublicQueryCache } from '../../lib/queryCache.js';
import { supabase } from '../../lib/supabaseClient.js';
import {
  STORAGE_BUCKETS,
  deleteStorageFiles,
  resolveStorageImageUrl,
  uploadMediaFile,
} from '../storageService.js';
import {
  requireAuthenticatedAdminSession,
  requireSupabaseAdmin,
  slugify,
} from './adminDashboardService.js';

function formatBlogError(error, fallback = 'Blog operation failed.') {
  if (!error) return fallback;
  const msg = String(error.message || fallback);
  if (error.code === '23505' || msg.includes('blog_posts_slug_key')) {
    return 'An article with this URL slug already exists. Choose a slightly different slug.';
  }
  if (error.code === 'PGRST205') {
    return 'Blog tables have not been created yet. Run supabase/migrations/010_blog_management_system.sql in Supabase SQL Editor.';
  }
  return msg;
}

function normalizeAdminImage(row) {
  return {
    ...row,
    image_url: resolveStorageImageUrl(
      row.image_url || row.storage_path,
      STORAGE_BUCKETS.WEDDING_PHOTOS
    ),
  };
}

function normalizeAdminBlog(row) {
  const images = [...(row.blog_images || [])]
    .sort(
      (a, b) =>
        (a.display_order ?? 0) - (b.display_order ?? 0) ||
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
    )
    .map(normalizeAdminImage);

  return {
    ...row,
    is_published: Boolean(row.is_published || row.status === 'published'),
    cover_image_url: resolveStorageImageUrl(
      row.cover_image_url || row.cover_storage_path,
      STORAGE_BUCKETS.WEDDING_PHOTOS
    ),
    tags: Array.isArray(row.tags) ? row.tags : [],
    images,
  };
}

const ADMIN_BLOG_SELECT = `
  *,
  blog_images (
    id,
    blog_id,
    image_url,
    storage_path,
    alt_text,
    caption,
    display_order,
    created_at
  )
`;

export async function listAdminBlogCategories() {
  const guard = requireSupabaseAdmin('load blog categories');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const { data, error } = await supabase
    .from('blog_categories')
    .select('*')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    if (error.code === 'PGRST205') {
      return { data: [], tableMissing: true, error: null, configured: true };
    }
    return { data: [], error: error.message, configured: true };
  }

  return { data: data || [], error: null, configured: true };
}

export async function createAdminBlogCategory({ name, description = '' }) {
  const guard = await requireAuthenticatedAdminSession('create blog category');
  if (!guard.ok) return { ok: false, error: guard.error };

  const cleanName = name?.trim();
  const slug = slugify(cleanName);
  if (!cleanName || !slug) {
    return { ok: false, error: 'Category name is required.' };
  }

  const { data, error } = await supabase
    .from('blog_categories')
    .insert([
      {
        name: cleanName,
        slug,
        description: description?.trim() || null,
        display_order: 99,
        is_active: true,
      },
    ])
    .select()
    .single();

  if (error) return { ok: false, error: formatBlogError(error) };
  clearPublicQueryCache('blog:');
  return { ok: true, data, error: null };
}

export async function syncDefaultBlogCategories() {
  const guard = await requireAuthenticatedAdminSession('sync blog categories');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { error } = await supabase
    .from('blog_categories')
    .upsert(BLOG_CATEGORY_DEFINITIONS, { onConflict: 'slug' });

  if (error) return { ok: false, error: formatBlogError(error) };
  clearPublicQueryCache('blog:');
  return { ok: true, error: null };
}

export async function listAdminBlogs() {
  const guard = requireSupabaseAdmin('load blog posts');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const { data, error } = await supabase
    .from('blog_posts')
    .select(ADMIN_BLOG_SELECT)
    .order('updated_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    if (error.code === 'PGRST205') {
      return { data: [], tableMissing: true, error: null, configured: true };
    }
    return { data: [], error: error.message, configured: true };
  }

  return {
    data: (data || []).map(normalizeAdminBlog),
    error: null,
    configured: true,
  };
}

export async function saveAdminBlogPost({ id, payload, publish }) {
  const guard = await requireAuthenticatedAdminSession('save blog article');
  if (!guard.ok) return { ok: false, data: null, error: guard.error };

  const title = payload.title?.trim();
  const slug = slugify(payload.slug || title);
  if (!title || title.length < 2) {
    return { ok: false, data: null, error: 'Article title is required (min 2 characters).' };
  }
  if (!slug) {
    return { ok: false, data: null, error: 'Valid URL slug is required.' };
  }

  const isPublished =
    typeof publish === 'boolean'
      ? publish
      : Boolean(payload.is_published || payload.status === 'published');

  const row = {
    title,
    slug,
    excerpt: payload.excerpt?.trim() || null,
    content_html: sanitizeBlogHtml(payload.content_html || ''),
    category: payload.category?.trim() || 'Wedding Photography',
    category_id: payload.category_id || null,
    tags: normalizeBlogTags(payload.tags),
    author_name: payload.author_name?.trim() || 'Sanjay',
    cover_image_url: payload.cover_image_url?.trim() || null,
    cover_storage_path: payload.cover_storage_path?.trim() || null,
    cover_image_alt: payload.cover_image_alt?.trim() || title,
    status: isPublished ? 'published' : 'draft',
    is_published: isPublished,
    seo_title: payload.seo_title?.trim() || null,
    meta_description: payload.meta_description?.trim() || null,
    focus_keyword: payload.focus_keyword?.trim() || null,
    og_title: payload.og_title?.trim() || null,
    og_description: payload.og_description?.trim() || null,
    og_image_url: payload.og_image_url?.trim() || null,
    canonical_url: payload.canonical_url?.trim() || null,
  };

  if (isPublished && payload.published_at) {
    row.published_at = payload.published_at;
  }

  const query = id
    ? supabase.from('blog_posts').update(row).eq('id', id).select(ADMIN_BLOG_SELECT).single()
    : supabase.from('blog_posts').insert([row]).select(ADMIN_BLOG_SELECT).single();

  const { data, error } = await query;
  if (error) {
    return { ok: false, data: null, error: formatBlogError(error) };
  }

  clearPublicQueryCache('blog:');
  return { ok: true, data: normalizeAdminBlog(data), error: null };
}

export async function toggleBlogPublished(post, publish) {
  const guard = await requireAuthenticatedAdminSession('change publication status');
  if (!guard.ok) return { ok: false, error: guard.error };

  const updates = {
    is_published: Boolean(publish),
    status: publish ? 'published' : 'draft',
  };
  if (publish && !post.published_at) {
    updates.published_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('blog_posts')
    .update(updates)
    .eq('id', post.id)
    .select(ADMIN_BLOG_SELECT)
    .single();

  if (error) return { ok: false, error: formatBlogError(error) };
  clearPublicQueryCache('blog:');
  return { ok: true, data: normalizeAdminBlog(data), error: null };
}

export async function deleteAdminBlogPost(post) {
  const guard = await requireAuthenticatedAdminSession('delete blog article');
  if (!guard.ok) return { ok: false, error: guard.error };

  const storagePaths = [];
  if (post.cover_storage_path) storagePaths.push(post.cover_storage_path);
  (post.images || []).forEach((img) => {
    if (img.storage_path) storagePaths.push(img.storage_path);
  });

  const { error } = await supabase.from('blog_posts').delete().eq('id', post.id);
  if (error) return { ok: false, error: formatBlogError(error) };

  if (storagePaths.length > 0) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, storagePaths);
  }

  clearPublicQueryCache('blog:');
  return { ok: true, error: null };
}

/**
 * Uploads an image directly into Supabase Storage (`wedding-photos`) and
 * associates it with the specified blog post in `public.blog_images`.
 * Supports unlimited images per blog post.
 */
export async function uploadBlogImage({
  blogId,
  blogSlug,
  file,
  altText,
  caption,
  displayOrder = 0,
  onProgress,
}) {
  const guard = await requireAuthenticatedAdminSession('upload blog image');
  if (!guard.ok) return { ok: false, data: null, error: guard.error };

  if (!blogId) {
    return {
      ok: false,
      data: null,
      error: 'Blog record must exist before attaching images.',
    };
  }

  const folder = `blog-${slugify(blogSlug) || blogId}`;
  const uploadRes = await uploadMediaFile({
    bucket: STORAGE_BUCKETS.WEDDING_PHOTOS,
    folder,
    file,
    onProgress,
  });

  if (!uploadRes.ok) {
    return { ok: false, data: null, error: uploadRes.error };
  }

  const defaultAlt =
    altText?.trim() ||
    file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
    'Chitrakala Production photograph';

  const { data, error: dbErr } = await supabase
    .from('blog_images')
    .insert([
      {
        blog_id: blogId,
        image_url: uploadRes.publicUrl,
        storage_path: uploadRes.path,
        alt_text: defaultAlt,
        caption: caption?.trim() || null,
        display_order: Number(displayOrder) || 0,
      },
    ])
    .select()
    .single();

  if (dbErr) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [uploadRes.path]);
    return { ok: false, data: null, error: formatBlogError(dbErr) };
  }

  clearPublicQueryCache('blog:');
  return { ok: true, data: normalizeAdminImage(data), error: null };
}

export async function updateBlogImageMetadata(id, payload) {
  const guard = await requireAuthenticatedAdminSession('update blog image details');
  if (!guard.ok) return { ok: false, data: null, error: guard.error };

  const { data, error } = await supabase
    .from('blog_images')
    .update({
      alt_text: payload.alt_text?.trim() || null,
      caption: payload.caption?.trim() || null,
      display_order: Number(payload.display_order) || 0,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) return { ok: false, data: null, error: formatBlogError(error) };
  clearPublicQueryCache('blog:');
  return { ok: true, data: normalizeAdminImage(data), error: null };
}

export async function bulkReorderBlogImages(items) {
  const guard = await requireAuthenticatedAdminSession('reorder blog images');
  if (!guard.ok) return { ok: false, error: guard.error };

  const results = await Promise.all(
    items.map(({ id, display_order }) =>
      supabase
        .from('blog_images')
        .update({ display_order: Number(display_order) || 0 })
        .eq('id', id)
    )
  );

  const failed = results.find((r) => r.error);
  if (failed) return { ok: false, error: formatBlogError(failed.error) };
  clearPublicQueryCache('blog:');
  return { ok: true, error: null };
}

export async function deleteBlogImage(imageRow) {
  const guard = await requireAuthenticatedAdminSession('delete blog image');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { error } = await supabase
    .from('blog_images')
    .delete()
    .eq('id', imageRow.id);
  if (error) return { ok: false, error: formatBlogError(error) };

  if (imageRow.storage_path) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [
      imageRow.storage_path,
    ]);
  }

  clearPublicQueryCache('blog:');
  return { ok: true, error: null };
}
