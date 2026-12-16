-- ==============================================================================
-- Chitrakala Production — Row Level Security Policies
-- Migration: 002_rls_policies.sql
--
-- Security Model (Step 7 — Public Foundation):
-- - Public visitors (`anon` & unprivileged `authenticated`) may ONLY read
--   explicitly published portfolio records, active services, and safe public
--   website_settings keys, and may ONLY insert new enquiries.
-- - Public visitors CANNOT read enquiries, read unpublished albums/films,
--   or insert/update/delete any content or settings.
-- - Authenticated Admin write policies will be added in the next phase
--   after Admin Auth & role verification are implemented.
-- ==============================================================================

ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_films ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 1. albums: Public can read published albums only
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published albums" ON public.albums;
CREATE POLICY "Public read published albums"
  ON public.albums
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

-- ------------------------------------------------------------------------------
-- 2. album_images: Public can read images belonging to published albums only
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published album images" ON public.album_images;
CREATE POLICY "Public read published album images"
  ON public.album_images
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.albums a
      WHERE a.id = album_images.album_id
        AND a.is_published = true
    )
  );

-- ------------------------------------------------------------------------------
-- 3. wedding_films: Public can read published wedding films only
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published wedding films" ON public.wedding_films;
CREATE POLICY "Public read published wedding films"
  ON public.wedding_films
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

-- ------------------------------------------------------------------------------
-- 4. services: Public can read active services only
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read active services" ON public.services;
CREATE POLICY "Public read active services"
  ON public.services
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- ------------------------------------------------------------------------------
-- 5. enquiries: Public can ONLY submit new enquiries; NO public SELECT/UPDATE/DELETE
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public submit enquiries" ON public.enquiries;
CREATE POLICY "Public submit enquiries"
  ON public.enquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND char_length(trim(customer_name)) >= 2
    AND char_length(regexp_replace(phone, '\D', '', 'g')) >= 10
    AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
    AND char_length(trim(event_type)) >= 2
    AND char_length(trim(message)) >= 10
  );

-- ------------------------------------------------------------------------------
-- 6. website_settings: Public read restricted strictly to safe public keys
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read safe website settings" ON public.website_settings;
CREATE POLICY "Public read safe website settings"
  ON public.website_settings
  FOR SELECT
  TO anon, authenticated
  USING (
    setting_key IN (
      'studio_tagline',
      'hero_media',
      'public_contact',
      'service_areas'
    )
  );
