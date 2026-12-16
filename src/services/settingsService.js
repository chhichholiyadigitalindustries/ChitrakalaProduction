import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js';

export async function fetchPublicSettings() {
  if (!isSupabaseConfigured()) {
    return {
      data: {},
      source: 'default-config',
      error: null,
    };
  }

  const { data, error } = await supabase
    .from('website_settings')
    .select('setting_key, setting_value, updated_at');

  if (error) {
    return {
      data: {},
      source: 'supabase',
      error: error.message || 'Unable to load website settings.',
    };
  }

  const settingsMap = {};
  (data || []).forEach((row) => {
    settingsMap[row.setting_key] = row.setting_value;
  });

  return {
    data: settingsMap,
    source: 'supabase',
    error: null,
  };
}
