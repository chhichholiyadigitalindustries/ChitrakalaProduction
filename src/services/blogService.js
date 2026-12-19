import {
  ALL_BLOG_CATEGORIES_LABEL,
  BLOG_CATEGORIES,
} from '../config/blogCategories.js';
import { estimateReadingTimeMinutes, formatBlogDate } from '../lib/blogContent.js';
import { cachedQuery, getCachedQuery } from '../lib/queryCache.js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseConfig.js';
import {
  STORAGE_BUCKETS,
  resolveStorageImageUrl,
} from './storageService.js';

function mapBlogImage(row) {
  const url = resolveStorageImageUrl(
    row.image_url || row.storage_path,
    STORAGE_BUCKETS.WEDDING_PHOTOS
  );
  if (!url) return null;
  return {
    id: row.id,
    blogId: row.blog_id,
    src: url,
    thumbnailSrc: url,
    fullSrc: url,
    storagePath: row.storage_path || null,
    alt: row.alt_text || 'Chitrakala Production blog photograph',
    caption: row.caption || '',
    displayOrder: row.display_order ?? 0,
  };
}

function mapBlogPost(row) {
  const images = [...(row.blog_images || [])]
    .sort(
      (a, b) =>
        (a.display_order ?? 0) - (b.display_order ?? 0) ||
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
    )
    .map(mapBlogImage)
    .filter(Boolean);

  const coverUrl =
    resolveStorageImageUrl(
      row.cover_image_url || row.cover_storage_path,
      STORAGE_BUCKETS.WEDDING_PHOTOS
    ) ||
    images[0]?.src ||
    null;

  const publishedDate = row.published_at || row.created_at;

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt || '',
    contentHtml: row.content_html || '',
    category: row.category || 'Wedding Photography',
    tags: Array.isArray(row.tags) ? row.tags : [],
    authorName: row.author_name || 'Sanjay',
    coverImage: coverUrl,
    coverAlt: row.cover_image_alt || row.title,
    isPublished: Boolean(row.is_published || row.status === 'published'),
    status: row.status || (row.is_published ? 'published' : 'draft'),
    publishedAt: publishedDate,
    publishedDateFormatted: formatBlogDate(publishedDate),
    updatedAt: row.updated_at || publishedDate,
    readingMinutes: estimateReadingTimeMinutes(row.content_html),
    images,
    seoTitle: row.seo_title || row.title,
    metaDescription: row.meta_description || row.excerpt || '',
    focusKeyword: row.focus_keyword || '',
    ogTitle: row.og_title || row.seo_title || row.title,
    ogDescription:
      row.og_description || row.meta_description || row.excerpt || '',
    ogImageUrl: row.og_image_url || coverUrl,
    canonicalUrl: row.canonical_url || '',
  };
}

const BLOG_SELECT_FIELDS = `
  id,
  title,
  slug,
  excerpt,
  content_html,
  category,
  tags,
  author_name,
  cover_image_url,
  cover_storage_path,
  cover_image_alt,
  status,
  is_published,
  published_at,
  seo_title,
  meta_description,
  focus_keyword,
  og_title,
  og_description,
  og_image_url,
  canonical_url,
  created_at,
  updated_at,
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

export async function fetchPublicBlogCategories() {
  const fallback = [ALL_BLOG_CATEGORIES_LABEL, ...BLOG_CATEGORIES];
  if (!isSupabaseConfigured()) return fallback;

  return cachedQuery('blog:categories', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) return fallback;

    const { data, error } = await supabase
      .from('blog_categories')
      .select('name')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return fallback;
    }

    return [ALL_BLOG_CATEGORIES_LABEL, ...data.map((r) => r.name)];
  });
}

function filterByCategory(posts, category) {
  if (!category || category === ALL_BLOG_CATEGORIES_LABEL) return posts;
  return posts.filter((p) => p.category === category);
}

export async function fetchPublishedBlogs({
  category = ALL_BLOG_CATEGORIES_LABEL,
} = {}) {
  if (!isSupabaseConfigured()) {
    return { data: [], source: 'supabase-unconfigured', error: null };
  }

  const warm = getCachedQuery('blog:published:all');
  if (warm && !warm.error) {
    return {
      data: filterByCategory(warm.data, category),
      source: warm.source,
      error: null,
    };
  }

  const allRes = await cachedQuery('blog:published:all', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return { data: [], source: 'supabase-unconfigured', error: null };
    }

    const { data, error } = await supabase
      .from('blog_posts')
      .select(BLOG_SELECT_FIELDS)
      .eq('is_published', true)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === 'PGRST205') {
        return { data: [], tableMissing: true, source: 'supabase', error: null };
      }
      return {
        data: [],
        source: 'supabase',
        error: error.message || 'Unable to load blog articles.',
      };
    }

    return {
      data: (data || []).map(mapBlogPost),
      source: 'supabase',
      error: null,
    };
  });

  if (allRes.error) return allRes;

  return {
    data: filterByCategory(allRes.data, category),
    source: allRes.source,
    tableMissing: Boolean(allRes.tableMissing),
    error: null,
  };
}

export async function fetchBlogBySlug(slug, { previewDraft = false } = {}) {
  if (!isSupabaseConfigured() || !slug) {
    return { data: null, error: null };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) return { data: null, error: null };

  // Support authenticated admin preview of draft posts safely
  let allowDraft = false;
  if (previewDraft) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      const { fetchActiveAdminProfile } = await import('./authService.js');
      const adminCheck = await fetchActiveAdminProfile(session.user.id);
      allowDraft = Boolean(adminCheck.authorized);
    }
  }

  let query = supabase
    .from('blog_posts')
    .select(BLOG_SELECT_FIELDS)
    .eq('slug', slug)
    .limit(1);

  if (!allowDraft) {
    query = query.eq('is_published', true).eq('status', 'published');
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    if (error.code === 'PGRST205') {
      return { data: null, tableMissing: true, error: null };
    }
    return { data: null, error: error.message || 'Unable to load blog article.' };
  }

  if (!data) {
    return { data: null, error: null };
  }

  const post = mapBlogPost(data);

  // Load up to 3 related published posts in the same category (or recent fallback)
  const listRes = await fetchPublishedBlogs({
    category: ALL_BLOG_CATEGORIES_LABEL,
  });
  const candidates = (listRes.data || []).filter((item) => item.id !== post.id);
  const sameCategory = candidates.filter((item) => item.category === post.category);
  const others = candidates.filter((item) => item.category !== post.category);
  const related = [...sameCategory, ...others].slice(0, 3);

  return {
    data: {
      post,
      related,
      isDraftPreview: allowDraft && !post.isPublished,
    },
    error: null,
  };
}
