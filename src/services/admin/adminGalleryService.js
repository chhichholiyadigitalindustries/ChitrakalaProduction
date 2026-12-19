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

function normalizePhotoRow(row) {
  if (!row) return null;
  const resolvedUrl = resolveStorageImageUrl(
    row.image_url || row.image_path || row.storage_path,
    STORAGE_BUCKETS.WEDDING_PHOTOS
  );
  return {
    ...row,
    image_url: resolvedUrl,
    image_title: row.image_title || row.image_alt || '',
    effectiveCategory: row.category || row.albums?.category || '',
    effectivePublished:
      row.album_id && row.albums
        ? Boolean(row.albums.is_published)
        : row.is_published !== false,
  };
}

function isMigration009Error(error) {
  if (!error) return false;
  const msg = String(error.message || '');
  return (
    error.code === '42703' ||
    error.code === '23502' ||
    error.code === 'PGRST204' ||
    /column .*category.* does not exist|null value in column "album_id"/i.test(
      msg
    )
  );
}

export async function listAdminPhotos() {
  const guard = requireSupabaseAdmin('load gallery photos');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const { data, error } = await supabase
    .from('album_images')
    .select('*, albums(id, title, slug, category, is_published)')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message, configured: true };
  const rows = (data || []).map(normalizePhotoRow).filter(Boolean);
  return { data: rows, error: null, configured: true };
}

export async function uploadCategoryPhoto({
  category,
  file,
  imageTitle,
  imageDescription,
  aspectRatio = '4/5',
  displayOrder = 0,
  isPublished = true,
  onProgress,
}) {
  const authGuard = await requireAuthenticatedAdminSession(
    'upload category photographs'
  );
  if (!authGuard.ok) {
    return { ok: false, data: null, error: authGuard.error };
  }

  const trimmedCat = category?.trim();
  if (!trimmedCat) {
    return {
      ok: false,
      data: null,
      error: 'Please select a photography category before uploading.',
    };
  }

  const folder = `categories-${slugify(trimmedCat) || 'general'}`;
  const uploadRes = await uploadMediaFile({
    bucket: STORAGE_BUCKETS.WEDDING_PHOTOS,
    folder,
    file,
    onProgress,
  });

  if (!uploadRes.ok) {
    return { ok: false, data: null, error: uploadRes.error };
  }

  const defaultTitle =
    imageTitle?.trim() ||
    file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
    trimmedCat;

  const { data, error: dbErr } = await supabase
    .from('album_images')
    .insert([
      {
        album_id: null,
        category: trimmedCat,
        is_published: Boolean(isPublished),
        image_url: uploadRes.publicUrl,
        image_path: uploadRes.path,
        storage_path: uploadRes.path,
        image_title: defaultTitle,
        image_alt: defaultTitle,
        image_description: imageDescription?.trim() || null,
        aspect_ratio: aspectRatio || '4/5',
        display_order: Number(displayOrder) || 0,
      },
    ])
    .select('*, albums(id, title, slug, category, is_published)')
    .single();

  if (dbErr) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [uploadRes.path]);
    if (isMigration009Error(dbErr)) {
      return {
        ok: false,
        needsMigration: true,
        data: null,
        error:
          'Database schema needs migration 009_photography_categories_and_gallery.sql before saving category-wise gallery uploads. Run it once in Supabase SQL Editor.',
      };
    }
    return { ok: false, data: null, error: dbErr.message };
  }

  clearPublicQueryCache('gallery:');
  clearPublicQueryCache('albums:');
  return { ok: true, data: normalizePhotoRow(data), error: null };
}

export async function updateAdminPhotoMetadata(id, payload) {
  const guard = requireSupabaseAdmin('update photo metadata');
  if (!guard.ok) return { ok: false, error: guard.error };

  const title = payload.image_title?.trim() || null;
  const updates = {
    image_title: title,
    image_alt: title,
    image_description: payload.image_description?.trim() || null,
    aspect_ratio: payload.aspect_ratio || '4/5',
    display_order: Number(payload.display_order) || 0,
    is_featured: Boolean(payload.is_featured),
  };

  if (payload.category !== undefined) {
    updates.category = payload.category?.trim() || null;
  }
  if (payload.is_published !== undefined) {
    updates.is_published = Boolean(payload.is_published);
  }

  const { data, error } = await supabase
    .from('album_images')
    .update(updates)
    .eq('id', id)
    .select('*, albums(id, title, slug, category, is_published)')
    .single();

  if (error) return { ok: false, error: error.message };
  clearPublicQueryCache('gallery:');
  clearPublicQueryCache('albums:');
  return { ok: true, data: normalizePhotoRow(data), error: null };
}

export async function togglePhotoFeatured(id, isFeatured) {
  const guard = requireSupabaseAdmin('update featured photo status');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data, error } = await supabase
    .from('album_images')
    .update({ is_featured: Boolean(isFeatured) })
    .eq('id', id)
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  clearPublicQueryCache('gallery:');
  return { ok: true, data, error: null };
}

export async function bulkUpdatePhotoOrder(updatesList) {
  const guard = requireSupabaseAdmin('reorder photos');
  if (!guard.ok) return { ok: false, error: guard.error };

  const results = await Promise.all(
    updatesList.map(({ id, display_order }) =>
      supabase
        .from('album_images')
        .update({ display_order: Number(display_order) || 0 })
        .eq('id', id)
    )
  );

  const failed = results.find((r) => r.error);
  if (failed) return { ok: false, error: failed.error.message };
  clearPublicQueryCache('gallery:');
  clearPublicQueryCache('albums:');
  return { ok: true, error: null };
}

export async function deleteAdminPhoto(id) {
  const guard = requireSupabaseAdmin('delete this photo');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data: photoRow } = await supabase
    .from('album_images')
    .select('storage_path, image_path')
    .eq('id', id)
    .maybeSingle();

  const { error } = await supabase.from('album_images').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };

  const storageKey = photoRow?.storage_path || photoRow?.image_path;
  if (storageKey) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [storageKey]);
  }

  clearPublicQueryCache('gallery:');
  clearPublicQueryCache('albums:');
  return { ok: true, error: null };
}
