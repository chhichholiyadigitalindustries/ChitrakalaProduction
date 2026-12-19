import { PHOTOGRAPHY_CATEGORY_DEFINITIONS } from '../../config/photographyCategories.js';
import { clearPublicQueryCache } from '../../lib/queryCache.js';
import { supabase } from '../../lib/supabaseClient.js';
import { requireSupabaseAdmin, slugify } from './adminDashboardService.js';

const LEGACY_ALBUM_CATEGORY_SLUGS = [
  'weddings',
  'pre-weddings',
  'engagements',
  'bridal-portraits',
  'groom-portraits',
  'baby-and-family',
];

export async function listAdminCategories() {
  const guard = requireSupabaseAdmin('load categories');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const [catRes, albumsRes, filmsRes, directImgRes] = await Promise.all([
    supabase
      .from('categories')
      .select('*')
      .order('scope', { ascending: true })
      .order('display_order', { ascending: true }),
    supabase.from('albums').select('category'),
    supabase.from('wedding_films').select('category'),
    supabase.from('album_images').select('album_id, category').is('album_id', null),
  ]);

  if (catRes.error) {
    if (catRes.error.code === 'PGRST205') {
      return { data: [], tableMissing: true, error: null, configured: true };
    }
    return { data: [], error: catRes.error.message, configured: true };
  }

  const albumCounts = {};
  (albumsRes.data || []).forEach((r) => {
    if (r.category) albumCounts[r.category] = (albumCounts[r.category] || 0) + 1;
  });

  if (!directImgRes.error && Array.isArray(directImgRes.data)) {
    directImgRes.data.forEach((r) => {
      if (r.category) albumCounts[r.category] = (albumCounts[r.category] || 0) + 1;
    });
  }

  const filmCounts = {};
  (filmsRes.data || []).forEach((r) => {
    if (r.category) filmCounts[r.category] = (filmCounts[r.category] || 0) + 1;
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

/**
 * Ensures the 11 photography categories exist & are active in `public.categories`,
 * and deactivates unused legacy category entries cleanly.
 */
export async function syncDefaultPhotographyCategories() {
  const guard = requireSupabaseAdmin('sync photography categories');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data: existingCats, error: fetchErr } = await supabase
    .from('categories')
    .select('id, name, slug, scope')
    .eq('scope', 'album');

  if (fetchErr) return { ok: false, error: fetchErr.message };

  const { error: upsertErr } = await supabase
    .from('categories')
    .upsert(PHOTOGRAPHY_CATEGORY_DEFINITIONS, { onConflict: 'slug' });

  if (upsertErr) return { ok: false, error: upsertErr.message };

  // Deactivate unreferenced legacy 6 categories if still active
  const legacyRows = (existingCats || []).filter((c) =>
    LEGACY_ALBUM_CATEGORY_SLUGS.includes(c.slug)
  );
  if (legacyRows.length > 0) {
    const [albRes, imgRes] = await Promise.all([
      supabase.from('albums').select('category'),
      supabase.from('album_images').select('category'),
    ]);
    const inUse = new Set([
      ...(albRes.data || []).map((r) => r.category).filter(Boolean),
      ...(!imgRes.error && imgRes.data
        ? imgRes.data.map((r) => r.category).filter(Boolean)
        : []),
    ]);

    const unusedIds = legacyRows
      .filter((r) => !inUse.has(r.name))
      .map((r) => r.id);

    if (unusedIds.length > 0) {
      await supabase
        .from('categories')
        .update({ is_active: false, display_order: 99 })
        .in('id', unusedIds);
    }
  }

  clearPublicQueryCache('albums:categories');
  return { ok: true, error: null };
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
  clearPublicQueryCache('albums:categories');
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

  // Keep referenced albums, gallery images, and films aligned when a category name changes
  if (previousName && previousName !== name) {
    if (data.scope === 'album') {
      await Promise.all([
        supabase
          .from('albums')
          .update({ category: name })
          .eq('category', previousName),
        supabase
          .from('album_images')
          .update({ category: name })
          .eq('category', previousName),
      ]);
    } else if (data.scope === 'film') {
      await supabase
        .from('wedding_films')
        .update({ category: name })
        .eq('category', previousName);
    }
  }

  clearPublicQueryCache('albums:');
  clearPublicQueryCache('gallery:');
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
  clearPublicQueryCache('albums:categories');
  return { ok: true, error: null };
}
