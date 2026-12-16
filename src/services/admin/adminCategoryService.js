import { supabase } from '../../lib/supabaseClient.js';
import { requireSupabaseAdmin, slugify } from './adminDashboardService.js';

export async function listAdminCategories() {
  const guard = requireSupabaseAdmin('load categories');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const [catRes, albumsRes, filmsRes] = await Promise.all([
    supabase
      .from('categories')
      .select('*')
      .order('scope', { ascending: true })
      .order('display_order', { ascending: true }),
    supabase.from('albums').select('category'),
    supabase.from('wedding_films').select('category'),
  ]);

  if (catRes.error) {
    if (catRes.error.code === 'PGRST205') {
      return { data: [], tableMissing: true, error: null, configured: true };
    }
    return { data: [], error: catRes.error.message, configured: true };
  }

  const albumCounts = {};
  (albumsRes.data || []).forEach((r) => {
    albumCounts[r.category] = (albumCounts[r.category] || 0) + 1;
  });

  const filmCounts = {};
  (filmsRes.data || []).forEach((r) => {
    filmCounts[r.category] = (filmCounts[r.category] || 0) + 1;
  });

  const enriched = (catRes.data || []).map((cat) => ({
    ...cat,
    referenceCount:
      cat.scope === 'album'
        ? albumCounts[cat.name] || 0
        : filmCounts[cat.name] || 0,
  }));

  return { data: enriched, error: null, configured: true };
}

export async function createAdminCategory(payload) {
  const guard = requireSupabaseAdmin('create a category');
  if (!guard.ok) return { ok: false, error: guard.error };

  const name = payload.name?.trim();
  const slug = slugify(payload.slug || name);
  if (!name || !slug) {
    return { ok: false, error: 'Category name is required.' };
  }

  const { data, error } = await supabase
    .from('categories')
    .insert([
      {
        name,
        slug,
        scope: payload.scope || 'album',
        display_order: Number(payload.display_order) || 0,
        is_active: payload.is_active !== false,
      },
    ])
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}

export async function updateAdminCategory(id, payload, previousName) {
  const guard = requireSupabaseAdmin('update this category');
  if (!guard.ok) return { ok: false, error: guard.error };

  const name = payload.name?.trim();
  const slug = slugify(payload.slug || name);
  if (!name || !slug) {
    return { ok: false, error: 'Category name is required.' };
  }

  const { data, error } = await supabase
    .from('categories')
    .update({
      name,
      slug,
      display_order: Number(payload.display_order) || 0,
      is_active: Boolean(payload.is_active),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) return { ok: false, error: error.message };

  // Keep referenced albums/films aligned when a category name changes
  if (previousName && previousName !== name) {
    if (data.scope === 'album') {
      await supabase
        .from('albums')
        .update({ category: name })
        .eq('category', previousName);
    } else if (data.scope === 'film') {
      await supabase
        .from('wedding_films')
        .update({ category: name })
        .eq('category', previousName);
    }
  }

  return { ok: true, data, error: null };
}

export async function deleteAdminCategory(category) {
  const guard = requireSupabaseAdmin('delete this category');
  if (!guard.ok) return { ok: false, error: guard.error };

  if ((category.referenceCount || 0) > 0) {
    return {
      ok: false,
      error: `Cannot delete "${category.name}" because ${category.referenceCount} item(s) still reference it. Reassign or deactivate it instead.`,
    };
  }

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', category.id);

  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}
