import { publicAsset } from '../config/seo.js';
import { FEATURED_STORIES_PLACEHOLDERS, WEDDING_ALBUMS } from '../data/placeholderMedia.js';
import { cachedQuery } from '../lib/queryCache.js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseConfig.js';
import {
  STORAGE_BUCKETS,
  resolveStorageImageUrl,
} from './storageService.js';

export async function fetchAlbumImages(albumId) {
  if (!isSupabaseConfigured()) {
    const album = WEDDING_ALBUMS.find((a) => a.id === albumId);
    return {
      data: album?.photos || [],
      source: 'placeholder-preview',
      error: null,
    };
  }

  return cachedQuery(`gallery:album:${albumId}`, async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return { data: [], source: 'placeholder-preview', error: null };
    }

    const { data, error } = await supabase
      .from('album_images')
      .select(
        'id, album_id, image_url, image_path, storage_path, image_title, image_alt, image_description, aspect_ratio, display_order'
      )
      .eq('album_id', albumId)
      .order('display_order', { ascending: true });

    if (error) {
      return {
        data: [],
        source: 'supabase',
        error: error.message || 'Unable to load album photographs.',
      };
    }

    const mapped = (data || []).map((row) => {
      const resolved = resolveStorageImageUrl(
        row.image_url || row.image_path || row.storage_path,
        STORAGE_BUCKETS.WEDDING_PHOTOS
      );
      return {
        id: row.id,
        title: row.image_title || row.image_alt || 'Wedding Plate',
        caption: row.image_description || '',
        aspectRatio: row.aspect_ratio || '4/5',
        thumbnailSrc: resolved,
        fullSrc: resolved,
        fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
        alt: row.image_alt || row.image_title || 'Chitrakala Production wedding photograph',
        isPlaceholder: false,
      };
    });

    return {
      data: mapped,
      source: 'supabase',
      error: null,
    };
  });
}

export async function fetchFeaturedGalleryPlates() {
  if (!isSupabaseConfigured()) {
    return {
      data: FEATURED_STORIES_PLACEHOLDERS,
      source: 'placeholder-preview',
      error: null,
    };
  }

  return cachedQuery('gallery:featured', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return {
        data: FEATURED_STORIES_PLACEHOLDERS,
        source: 'placeholder-preview',
        error: null,
      };
    }

    const { data, error } = await supabase
      .from('album_images')
      .select(
        `
      id,
      image_url,
      image_path,
      storage_path,
      image_title,
      image_alt,
      image_description,
      aspect_ratio,
      display_order,
      albums!inner ( id, title, category, is_published )
    `
      )
      .eq('albums.is_published', true)
      .order('display_order', { ascending: true })
      .limit(4);

    if (error) {
      return {
        data: [],
        source: 'supabase',
        error: error.message || 'Unable to load gallery highlights.',
      };
    }

    const plates = (data || []).map((row, idx) => {
      const resolved = resolveStorageImageUrl(
        row.image_url || row.image_path || row.storage_path,
        STORAGE_BUCKETS.WEDDING_PHOTOS
      );
      return {
        id: row.id,
        title: row.image_title || row.image_alt || row.albums?.title || 'Wedding Story',
        category: row.albums?.category || 'Weddings',
        subtitle: `Plate ${String(idx + 1).padStart(2, '0')} · ${
          row.albums?.category || 'Weddings'
        }`,
        aspectRatio: row.aspect_ratio || (idx === 0 || idx === 3 ? '3/2' : '4/5'),
        src: resolved,
        fullSrc: resolved,
        fallbackSrc: publicAsset('/placeholders/hero-ceremony.svg'),
        alt: row.image_alt || row.image_title || row.albums?.title || 'Wedding photograph',
        caption: row.image_description || '',
        isPlaceholder: false,
      };
    });

    if (plates.length === 0) {
      return {
        data: FEATURED_STORIES_PLACEHOLDERS,
        source: 'studio-showcase',
        error: null,
      };
    }

    return {
      data: [...plates, ...FEATURED_STORIES_PLACEHOLDERS].slice(0, 4),
      source: 'supabase',
      error: null,
    };
  });
}
