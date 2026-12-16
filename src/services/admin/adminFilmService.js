import { supabase } from '../../lib/supabaseClient.js';
import { requireSupabaseAdmin, slugify } from './adminDashboardService.js';

export async function listAdminFilms() {
  const guard = requireSupabaseAdmin('load wedding films');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const { data, error } = await supabase
    .from('wedding_films')
    .select('*, albums(id, title, slug)')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message, configured: true };
  return { data: data || [], error: null, configured: true };
}

export async function createAdminFilm(payload) {
  const guard = requireSupabaseAdmin('create a wedding film');
  if (!guard.ok) return { ok: false, error: guard.error };

  const slug = slugify(payload.slug || payload.title);
  if (!payload.title?.trim() || !slug || !payload.video_url?.trim()) {
    return {
      ok: false,
      error: 'Film title, slug, and video stream URL are required.',
    };
  }

  const row = {
    title: payload.title.trim(),
    slug,
    description: payload.description?.trim() || null,
    couple_names: payload.couple_names?.trim() || null,
    category: payload.category,
    album_id: payload.album_id || null,
    thumbnail_url: payload.thumbnail_url?.trim() || null,
    video_url: payload.video_url.trim(),
    is_featured: Boolean(payload.is_featured),
    is_published: Boolean(payload.is_published),
    display_order: Number(payload.display_order) || 0,
  };

  const { data, error } = await supabase
    .from('wedding_films')
    .insert([row])
    .select('*, albums(id, title, slug)')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}

export async function updateAdminFilm(id, payload) {
  const guard = requireSupabaseAdmin('update this wedding film');
  if (!guard.ok) return { ok: false, error: guard.error };

  const slug = slugify(payload.slug || payload.title);
  if (!payload.title?.trim() || !slug || !payload.video_url?.trim()) {
    return {
      ok: false,
      error: 'Film title, slug, and video stream URL are required.',
    };
  }

  const updates = {
    title: payload.title.trim(),
    slug,
    description: payload.description?.trim() || null,
    couple_names: payload.couple_names?.trim() || null,
    category: payload.category,
    album_id: payload.album_id || null,
    thumbnail_url: payload.thumbnail_url?.trim() || null,
    video_url: payload.video_url.trim(),
    is_featured: Boolean(payload.is_featured),
    is_published: Boolean(payload.is_published),
    display_order: Number(payload.display_order) || 0,
  };

  const { data, error } = await supabase
    .from('wedding_films')
    .update(updates)
    .eq('id', id)
    .select('*, albums(id, title, slug)')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}

export async function toggleFilmPublished(id, isPublished) {
  const guard = requireSupabaseAdmin('update film publication status');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data, error } = await supabase
    .from('wedding_films')
    .update({ is_published: Boolean(isPublished) })
    .eq('id', id)
    .select('*, albums(id, title, slug)')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}

export async function deleteAdminFilm(id) {
  const guard = requireSupabaseAdmin('delete this film');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { error } = await supabase.from('wedding_films').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}
