import { STUDIO_INFO } from '../config/studio.js';
import { cachedQuery } from '../lib/queryCache.js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseConfig.js';

export async function fetchActiveServices() {
  if (!isSupabaseConfigured()) {
    return {
      data: STUDIO_INFO.services,
      source: 'static-config',
      error: null,
    };
  }

  return cachedQuery('services:active', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return { data: STUDIO_INFO.services, source: 'static-config', error: null };
    }

    const { data, error } = await supabase
      .from('services')
      .select('id, title, description, image_url, is_active, display_order')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) {
      return {
        data: STUDIO_INFO.services,
        source: 'static-config-fallback',
        error:
          error.code === 'PGRST205'
            ? null
            : error.message || 'Unable to load services from database.',
      };
    }

    if (!data || data.length === 0) {
      return {
        data: STUDIO_INFO.services,
        source: 'static-config-fallback',
        error: null,
      };
    }

    const mapped = data.map((row, idx) => ({
      id: row.id,
      title: row.title,
      discipline:
        STUDIO_INFO.services[idx]?.discipline || 'Photography & Cinema',
      summary: row.description || '',
      imageUrl: row.image_url || null,
    }));

    return {
      data: mapped,
      source: 'supabase',
      error: null,
    };
  });
}
