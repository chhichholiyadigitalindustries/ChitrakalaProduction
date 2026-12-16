import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseConfig.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_MS = 25000;
let lastSuccessfulSubmitAt = 0;

export function validateEnquiry(payload) {
  const errors = {};

  if (!payload.fullName || payload.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const digits = (payload.phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    errors.phone = 'Please enter a valid 10-to-15 digit phone number.';
  }

  if (!payload.email || !EMAIL_REGEX.test(payload.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!payload.eventType || payload.eventType.trim().length < 2) {
    errors.eventType = 'Please select an event type.';
  }

  if (!payload.eventDate) {
    errors.eventDate = 'Please select your tentative event date.';
  }

  if (!payload.eventLocation || payload.eventLocation.trim().length < 2) {
    errors.eventLocation = 'Please enter your event city or venue location.';
  }

  if (!payload.message || payload.message.trim().length < 10) {
    errors.message =
      'Please share a brief note about your celebrations and coverage needs.';
  }

  return errors;
}

/**
 * Submits a validated enquiry to Supabase `enquiries` table.
 *
 * Security & Spam Prevention:
 * - Honeypot field (`website`) silently blocks automated bot fills.
 * - Minimum interaction time check prevents instant scripted POSTs.
 * - Client-side cooldown blocks accidental/spam rapid resubmissions.
 * - Inserts without `.select()` so strict RLS (INSERT-only for `anon`) succeeds
 *   without exposing private enquiry rows.
 * - Never fakes database persistence when Supabase env credentials are absent.
 */
export async function submitEnquiry(payload, { startedAt } = {}) {
  if (payload.website && payload.website.trim().length > 0) {
    return {
      ok: false,
      spamBlocked: true,
      errors: {},
      error: 'Unable to submit enquiry. Please contact the studio by phone.',
    };
  }

  const errors = validateEnquiry(payload);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, error: null };
  }

  if (startedAt && Date.now() - startedAt < 1200) {
    return {
      ok: false,
      spamBlocked: true,
      errors: {},
      error: 'Please take a moment to complete the form before submitting.',
    };
  }

  if (lastSuccessfulSubmitAt && Date.now() - lastSuccessfulSubmitAt < COOLDOWN_MS) {
    return {
      ok: false,
      errors: {},
      error: 'An enquiry was just sent. Please wait a moment before sending another.',
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      notConfigured: true,
      errors: {},
      error:
        'Online enquiry submission is not active yet because Supabase credentials are not configured. Your details were validated — please call +91 9812362098 or write on WhatsApp to reach us immediately.',
      payload,
    };
  }

  const row = {
    customer_name: payload.fullName.trim(),
    phone: payload.phone.trim(),
    email: payload.email.trim().toLowerCase(),
    event_type: payload.eventType.trim(),
    event_date: payload.eventDate || null,
    event_location: payload.eventLocation.trim(),
    message: payload.message.trim(),
    status: 'new',
  };

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      notConfigured: true,
      errors: {},
      error:
        'Online enquiry submission is not active yet because Supabase credentials are not configured.',
      payload,
    };
  }

  const { error } = await supabase.from('enquiries').insert([row]);

  if (error) {
    return {
      ok: false,
      errors: {},
      error:
        error.message ||
        'Could not save your enquiry right now. Please try again or call +91 9812362098.',
    };
  }

  lastSuccessfulSubmitAt = Date.now();

  return {
    ok: true,
    mode: 'supabase',
    submittedAt: new Date().toISOString(),
    payload,
  };
}
