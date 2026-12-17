import { isSupabaseConfigured, supabase } from '../../lib/supabaseClient.js';
import {
  STORAGE_BUCKETS,
  resolveStorageImageUrl,
} from '../storageService.js';

export function slugify(value) {
  return (value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function requireSupabaseAdmin(actionLabel = 'perform this action') {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      error: `Supabase is not configured. Add credentials to .env.local to ${actionLabel}.`,
    };
  }
  return { ok: true, error: null };
}

export async function requireAuthenticatedAdminSession(
  actionLabel = 'perform this action'
) {
  const base = requireSupabaseAdmin(actionLabel);
  if (!base.ok) return { ...base, configured: false, session: null };

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.user) {
    return {
      ok: false,
      configured: true,
      session: null,
      error: `Your administrator session is missing or expired. Sign in again to ${actionLabel}.`,
    };
  }

  return { ok: true, configured: true, session, error: null };
}

export async function fetchDashboardOverview() {
  const guard = requireSupabaseAdmin('load dashboard statistics');
  if (!guard.ok) {
    return {
      configured: false,
      stats: {
        totalAlbums: 0,
        publishedAlbums: 0,
        draftAlbums: 0,
        totalPhotos: 0,
        publishedFilms: 0,
        totalEnquiries: 0,
        newEnquiries: 0,
      },
      recentAlbums: [],
      recentPhotos: [],
      recentFilms: [],
      recentEnquiries: [],
      error: null,
    };
  }

  try {
    const [
      pubAlbumsCount,
      draftAlbumsCount,
      photosCount,
      pubFilmsCount,
      allEnquiriesCount,
      newEnquiriesCount,
      recentAlbumsRes,
      recentPhotosRes,
      recentFilmsRes,
      recentEnquiriesRes,
    ] = await Promise.all([
      supabase
        .from('albums')
        .select('id', { count: 'exact', head: true })
        .eq('is_published', true),
      supabase
        .from('albums')
        .select('id', { count: 'exact', head: true })
        .eq('is_published', false),
      supabase
        .from('album_images')
        .select('id', { count: 'exact', head: true }),
      supabase
        .from('wedding_films')
        .select('id', { count: 'exact', head: true })
        .eq('is_published', true),
      supabase.from('enquiries').select('id', { count: 'exact', head: true }),
      supabase
        .from('enquiries')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new'),
      supabase
        .from('albums')
        .select('id, title, slug, category, is_published, status, is_featured, cover_image, cover_image_path, created_at')
        .order('created_at', { ascending: false })
        .limit(4),
      supabase
        .from('album_images')
        .select('id, image_title, image_alt, image_url, image_path, storage_path, is_featured, created_at, albums(id, title, category)')
        .order('created_at', { ascending: false })
        .limit(6),
      supabase
        .from('wedding_films')
        .select('id, title, category, thumbnail_url, is_published, created_at')
        .order('created_at', { ascending: false })
        .limit(4),
      supabase
        .from('enquiries')
        .select('id, name, customer_name, phone, event_type, event_date, status, created_at')
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    const firstError =
      pubAlbumsCount.error ||
      draftAlbumsCount.error ||
      photosCount.error ||
      pubFilmsCount.error ||
      allEnquiriesCount.error ||
      newEnquiriesCount.error ||
      recentAlbumsRes.error ||
      recentPhotosRes.error ||
      recentFilmsRes.error ||
      recentEnquiriesRes.error;

    if (firstError) {
      return {
        configured: true,
        stats: {
          totalAlbums: 0,
          publishedAlbums: 0,
          draftAlbums: 0,
          totalPhotos: 0,
          publishedFilms: 0,
          totalEnquiries: 0,
          newEnquiries: 0,
        },
        recentAlbums: [],
        recentPhotos: [],
        recentFilms: [],
        recentEnquiries: [],
        error: firstError.message,
      };
    }

    const publishedAlbums = pubAlbumsCount.count ?? 0;
    const draftAlbums = draftAlbumsCount.count ?? 0;

    return {
      configured: true,
      stats: {
        totalAlbums: publishedAlbums + draftAlbums,
        publishedAlbums,
        draftAlbums,
        totalPhotos: photosCount.count ?? 0,
        publishedFilms: pubFilmsCount.count ?? 0,
        totalEnquiries: allEnquiriesCount.count ?? 0,
        newEnquiries: newEnquiriesCount.count ?? 0,
      },
      recentAlbums: recentAlbumsRes.data || [],
      recentPhotos: (recentPhotosRes.data || []).map((photo) => ({
        ...photo,
        resolvedUrl: resolveStorageImageUrl(
          photo.image_url || photo.image_path || photo.storage_path,
          STORAGE_BUCKETS.WEDDING_PHOTOS
        ),
      })),
      recentFilms: recentFilmsRes.data || [],
      recentEnquiries: recentEnquiriesRes.data || [],
      error: null,
    };
  } catch (err) {
    return {
      configured: true,
      stats: {
        totalAlbums: 0,
        publishedAlbums: 0,
        draftAlbums: 0,
        totalPhotos: 0,
        publishedFilms: 0,
        totalEnquiries: 0,
        newEnquiries: 0,
      },
      recentAlbums: [],
      recentPhotos: [],
      recentFilms: [],
      recentEnquiries: [],
      error: err?.message || 'Unable to fetch dashboard overview.',
    };
  }
}
