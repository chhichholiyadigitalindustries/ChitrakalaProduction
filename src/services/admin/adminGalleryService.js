import { supabase } from '../../lib/supabaseClient.js';
import { STORAGE_BUCKETS, deleteStorageFiles } from '../storageService.js';
import { requireSupabaseAdmin } from './adminDashboardService.js';

export async function listAdminPhotos() {
  const guard = requireSupabaseAdmin('load gallery photos');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const { data, error } = await supabase
    .from('album_images')
    .select('*, albums(id, title, slug, category, is_published)')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message, configured: true };
  return { data: data || [], error: null, configured: true };
}

export async function updateAdminPhotoMetadata(id, payload) {
  const guard = requireSupabaseAdmin('update photo metadata');
  if (!guard.ok) return { ok: false, error: guard.error };

  const updates = {
    image_title: payload.image_title?.trim() || null,
    image_description: payload.image_description?.trim() || null,
    aspect_ratio: payload.aspect_ratio || '4/5',
    display_order: Number(payload.display_order) || 0,
    is_featured: Boolean(payload.is_featured),
  };

  const { data, error } = await supabase
    .from('album_images')
    .update(updates)
    .eq('id', id)
    .select('*, albums(id, title, slug, category, is_published)')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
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
  return { ok: true, error: null };
}

export async function deleteAdminPhoto(id) {
  const guard = requireSupabaseAdmin('delete this photo');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data: photoRow } = await supabase
    .from('album_images')
    .select('storage_path')
    .eq('id', id)
    .maybeSingle();

  const { error } = await supabase.from('album_images').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };

  if (photoRow?.storage_path) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [
      photoRow.storage_path,
    ]);
  }

  return { ok: true, error: null };
}
