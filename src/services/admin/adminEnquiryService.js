import { supabase } from '../../lib/supabaseClient.js';
import { requireSupabaseAdmin } from './adminDashboardService.js';

export const ENQUIRY_STATUSES = [
  'new',
  'contacted',
  'confirmed',
  'closed',
];

export async function listAdminEnquiries() {
  const guard = requireSupabaseAdmin('view studio enquiries');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const { data, error } = await supabase
    .from('enquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message, configured: true };
  const normalized = (data || []).map((row) => ({
    ...row,
    customer_name: row.customer_name || row.name || '',
  }));
  return { data: normalized, error: null, configured: true };
}

export async function updateEnquiryStatus(id, status) {
  const guard = requireSupabaseAdmin('update enquiry status');
  if (!guard.ok) return { ok: false, error: guard.error };

  if (!ENQUIRY_STATUSES.includes(status)) {
    return { ok: false, error: `Invalid enquiry status: ${status}` };
  }

  const { data, error } = await supabase
    .from('enquiries')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, error: null };
}
