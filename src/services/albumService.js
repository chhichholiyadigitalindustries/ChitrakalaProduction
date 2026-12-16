import { publicAsset } from '../config/seo.js';
import { WEDDING_ALBUMS, WEDDING_CATEGORIES } from '../data/placeholderMedia.js';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js';
import {
  STORAGE_BUCKETS,
  resolveStorageImageUrl,
} from './storageService.js';

export async function fetchPublicAlbumCategories() {
  if (!isSupabaseConfigured() || !supabase) {
    return WEDDING_CATEGORIES;
  }

  const { data, error } = await supabase
    .from('categories')
    .select('name')
    .eq('scope', 'album')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return WEDDING_CATEGORIES;
  }

  return ['All Stories', ...data.map((row) => row.name)];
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

export async function fetchPublishedAlbums({ category = 'All Stories' } = {}) {
  if (!isSupabaseConfigured()) {
    const filtered =
      category === 'All Stories'
        ? WEDDING_ALBUMS
        : WEDDING_ALBUMS.filter((a) => a.category === category);
    return {
      data: filtered,
      source: 'placeholder-preview',
      error: null,
    };
  }

  let query = supabase
    .from('albums')
    .select(
      `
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
    `
    )
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (category !== 'All Stories') {
    query = query.eq('category', category);
  }

  const { data, error } = await query;

  if (error) {
    return {
      data: [],
      source: 'supabase',
      error: error.message || 'Unable to load wedding albums.',
    };
  }

  const albums = (data || []).map((row) => {
    const sortedImages = [...(row.album_images || [])]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map(mapDbImageRow);
    return mapDbAlbumRow(row, sortedImages);
  });

  const dbSlugs = new Set(albums.map((a) => a.slug));
  const studioShowcase = (
    category === 'All Stories'
      ? WEDDING_ALBUMS
      : WEDDING_ALBUMS.filter((a) => a.category === category)
  ).filter((a) => !dbSlugs.has(a.slug));

  return {
    data: [...albums, ...studioShowcase],
    source: albums.length > 0 ? 'supabase' : 'studio-showcase',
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

  const result = await fetchPublishedAlbums({ category: 'All Stories' });
  if (result.error) {
    return { data: null, source: 'supabase', error: result.error };
  }

  const featured =
    result.data.find((album) => album.featured) || result.data[0] || null;
  return {
    data: featured,
    source: 'supabase',
    error: null,
  };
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
