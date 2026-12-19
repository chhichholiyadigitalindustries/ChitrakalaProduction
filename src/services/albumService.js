import {
  ALL_CATEGORIES_LABEL,
  PHOTOGRAPHY_CATEGORIES,
} from '../config/photographyCategories.js';
import { publicAsset } from '../config/seo.js';
import { WEDDING_ALBUMS, WEDDING_CATEGORIES } from '../data/placeholderMedia.js';
import { cachedQuery, getCachedQuery } from '../lib/queryCache.js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseConfig.js';
import {
  STORAGE_BUCKETS,
  resolveStorageImageUrl,
} from './storageService.js';

const LEGACY_CATEGORY_SET = new Set([
  'Weddings',
  'Pre-Weddings',
  'Engagements',
  'Bridal Portraits',
  'Groom Portraits',
  'Baby & Family',
]);

export async function fetchPublicAlbumCategories() {
  const defaultList = [ALL_CATEGORIES_LABEL, ...PHOTOGRAPHY_CATEGORIES];
  if (!isSupabaseConfigured()) {
    return defaultList;
  }

  return cachedQuery('albums:categories', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) return defaultList;

    const { data, error } = await supabase
      .from('categories')
      .select('name')
      .eq('scope', 'album')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return defaultList;
    }

    const dbNames = data.map((row) => row.name).filter(Boolean);
    const hasOnlyLegacyDefaults =
      dbNames.length > 0 && dbNames.every((name) => LEGACY_CATEGORY_SET.has(name));

    if (hasOnlyLegacyDefaults) {
      return defaultList;
    }

    return [ALL_CATEGORIES_LABEL, ...dbNames];
  });
}

function formatEventDate(isoDate) {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function mapDbImageRow(row) {
  const resolvedUrl = resolveStorageImageUrl(
    row.image_url || row.image_path || row.storage_path,
    STORAGE_BUCKETS.WEDDING_PHOTOS
  );
  const titleText = row.image_title || row.image_alt || 'Wedding Frame';
  return {
    id: row.id,
    title: titleText,
    caption: row.image_description || '',
    aspectRatio: row.aspect_ratio || '4/5',
    thumbnailSrc: resolvedUrl,
    fullSrc: resolvedUrl,
    fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
    alt: row.image_alt || row.image_title || 'Chitrakala Production wedding photograph',
    storagePath: row.storage_path || row.image_path || null,
    displayOrder: row.display_order ?? 0,
    isPlaceholder: false,
  };
}

function mapDbAlbumRow(row, images = []) {
  const resolvedCover =
    resolveStorageImageUrl(
      row.cover_image || row.cover_image_path || row.cover_storage_path,
      STORAGE_BUCKETS.WEDDING_PHOTOS
    ) ||
    images[0]?.thumbnailSrc ||
    publicAsset('/placeholders/hero-ceremony.svg');

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    featured: Boolean(row.is_featured),
    published: Boolean(row.is_published || row.status === 'published'),
    coupleNames: row.couple_names || null,
    weddingDate: formatEventDate(row.event_date || row.wedding_date),
    location: row.event_location || row.location || null,
    coverImage: {
      thumbnailSrc: resolvedCover,
      fullSrc: resolvedCover,
      fallbackSrc: publicAsset('/placeholders/hero-ceremony.svg'),
      alt: `${row.title} — ${row.category}`,
      aspectRatio: '3/2',
    },
    description: row.description || '',
    photos: images,
    filmId: null,
    isPlaceholder: false,
  };
}

const ALBUM_SELECT_COLUMNS = `
  id,
  title,
  slug,
  couple_names,
  description,
  event_date,
  wedding_date,
  event_location,
  location,
  category,
  cover_image,
  cover_image_path,
  cover_storage_path,
  is_featured,
  is_published,
  status,
  display_order,
  album_images (
    id,
    image_url,
    image_path,
    storage_path,
    image_title,
    image_alt,
    image_description,
    aspect_ratio,
    display_order
  )
`;

function mapAlbumList(rows) {
  return (rows || []).map((row) => {
    const sortedImages = [...(row.album_images || [])]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map(mapDbImageRow);
    return mapDbAlbumRow(row, sortedImages);
  });
}

function filterAlbumsByCategory(albums, category) {
  if (
    !category ||
    category === 'All Stories' ||
    category === ALL_CATEGORIES_LABEL
  ) {
    return albums;
  }
  return albums.filter((album) => album.category === category);
}

export async function fetchPublishedAlbums({
  category = 'All Stories',
  includeShowcase = true,
} = {}) {
  if (!isSupabaseConfigured()) {
    return {
      data: includeShowcase ? filterAlbumsByCategory(WEDDING_ALBUMS, category) : [],
      source: 'placeholder-preview',
      error: null,
    };
  }

  const allRes = await cachedQuery('albums:published:db', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return { data: [], source: 'placeholder-preview', error: null };
    }

    const { data, error } = await supabase
      .from('albums')
      .select(ALBUM_SELECT_COLUMNS)
      .eq('is_published', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: [],
        source: 'supabase',
        error: error.message || 'Unable to load wedding albums.',
      };
    }

    const albums = mapAlbumList(data);
    return {
      data: albums,
      source: albums.length > 0 ? 'supabase' : 'studio-showcase',
      error: null,
    };
  });

  if (allRes.error) {
    return allRes;
  }

  let list = allRes.data || [];
  if (includeShowcase) {
    const dbSlugs = new Set(list.map((a) => a.slug));
    const studioShowcase = WEDDING_ALBUMS.filter((a) => !dbSlugs.has(a.slug));
    list = [...list, ...studioShowcase];
  }

  return {
    data: filterAlbumsByCategory(list, category),
    source: allRes.source,
    error: null,
  };
}

export async function fetchFeaturedAlbum() {
  if (!isSupabaseConfigured()) {
    return {
      data: WEDDING_ALBUMS.find((a) => a.featured) || WEDDING_ALBUMS[0],
      source: 'placeholder-preview',
      error: null,
    };
  }

  const cachedDb = getCachedQuery('albums:published:db');
  if (cachedDb && !cachedDb.error && cachedDb.data?.length > 0) {
    return {
      data:
        cachedDb.data.find((album) => album.featured) ||
        cachedDb.data[0] ||
        null,
      source: cachedDb.source,
      error: null,
    };
  }

  return cachedQuery('albums:featured:single', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return {
        data: WEDDING_ALBUMS.find((a) => a.featured) || WEDDING_ALBUMS[0],
        source: 'placeholder-preview',
        error: null,
      };
    }

    const { data, error } = await supabase
      .from('albums')
      .select(ALBUM_SELECT_COLUMNS)
      .eq('is_published', true)
      .order('is_featured', { ascending: false })
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      return {
        data: null,
        source: 'supabase',
        error: error.message || 'Unable to load featured album.',
      };
    }

    const mapped = mapAlbumList(data);
    const fallback = WEDDING_ALBUMS.find((a) => a.featured) || WEDDING_ALBUMS[0];
    return {
      data: mapped[0] || fallback,
      source: mapped.length > 0 ? 'supabase' : 'studio-showcase',
      error: null,
    };
  });
}

export async function fetchAlbumBySlug(slug) {
  if (!isSupabaseConfigured()) {
    const index = WEDDING_ALBUMS.findIndex((a) => a.slug === slug);
    if (index === -1) {
      return { data: null, source: 'placeholder-preview', error: null };
    }
    return {
      data: {
        album: WEDDING_ALBUMS[index],
        prevAlbum:
          WEDDING_ALBUMS[
            (index - 1 + WEDDING_ALBUMS.length) % WEDDING_ALBUMS.length
          ],
        nextAlbum: WEDDING_ALBUMS[(index + 1) % WEDDING_ALBUMS.length],
      },
      source: 'placeholder-preview',
      error: null,
    };
  }

  const allRes = await fetchPublishedAlbums({ category: 'All Stories' });
  if (allRes.error) {
    return { data: null, source: 'supabase', error: allRes.error };
  }

  const albums = allRes.data;
  const index = albums.findIndex((a) => a.slug === slug);
  if (index === -1) {
    return { data: null, source: 'supabase', error: null };
  }

  return {
    data: {
      album: albums[index],
      prevAlbum: albums[(index - 1 + albums.length) % albums.length],
      nextAlbum: albums[(index + 1) % albums.length],
    },
    source: 'supabase',
    error: null,
  };
}
