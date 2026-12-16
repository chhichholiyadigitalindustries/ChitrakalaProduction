import { supabase } from '../../lib/supabaseClient.js';
import { requireSupabaseAdmin } from './adminDashboardService.js';

export async function loadWebsiteContentBundle() {
  const guard = requireSupabaseAdmin('load website content');
  if (!guard.ok) {
    return {
      configured: false,
      settings: {},
      services: [],
      featuredAlbums: [],
      error: null,
    };
  }

  const [settingsRes, servicesRes, albumsRes] = await Promise.all([
    supabase.from('website_settings').select('*'),
    supabase
      .from('services')
      .select('*')
      .order('display_order', { ascending: true }),
    supabase
      .from('albums')
      .select('id, title, category, is_featured, is_published')
      .order('display_order', { ascending: true }),
  ]);

  const servicesMissing = servicesRes.error?.code === 'PGRST205';
  const firstError =
    settingsRes.error ||
    (servicesRes.error && !servicesMissing ? servicesRes.error : null) ||
    albumsRes.error;

  if (firstError) {
    return {
      configured: true,
      servicesAvailable: !servicesMissing,
      settings: {},
      services: [],
      featuredAlbums: [],
      error: firstError.message,
    };
  }

  const settings = {};
  (settingsRes.data || []).forEach((row) => {
    settings[row.setting_key] = row.setting_value;
  });

  return {
    configured: true,
    servicesAvailable: !servicesMissing,
    settings,
    services: servicesMissing ? [] : servicesRes.data || [],
    featuredAlbums: albumsRes.data || [],
    error: null,
  };
}

export async function upsertWebsiteSetting(settingKey, settingValue) {
  const guard = requireSupabaseAdmin('save website settings');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data, error } = await supabase
    .from('website_settings')
    .upsert(
      {
        setting_key: settingKey,
        setting_value: settingValue,
      },
      { onConflict: 'setting_key' }
    )
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}

export async function toggleAlbumFeaturedStatus(albumId, isFeatured) {
  const guard = requireSupabaseAdmin('update featured album');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data, error } = await supabase
    .from('albums')
    .update({ is_featured: Boolean(isFeatured) })
    .eq('id', albumId)
    .select('id, title, category, is_featured, is_published')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}

export async function saveAdminService(service) {
  const guard = requireSupabaseAdmin('save studio service');
  if (!guard.ok) return { ok: false, error: guard.error };

  if (!service.title?.trim()) {
    return { ok: false, error: 'Service title is required.' };
  }

  const row = {
    title: service.title.trim(),
    description: service.description?.trim() || null,
    image_url: service.image_url?.trim() || null,
    is_active: service.is_active !== false,
    display_order: Number(service.display_order) || 0,
  };

  if (service.id) {
    const { data, error } = await supabase
      .from('services')
      .update(row)
      .eq('id', service.id)
      .select()
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data, error: null };
  }

  const { data, error } = await supabase
    .from('services')
    .insert([row])
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}

export async function deleteAdminService(id) {
  const guard = requireSupabaseAdmin('delete studio service');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { error } = await supabase.from('services').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}
