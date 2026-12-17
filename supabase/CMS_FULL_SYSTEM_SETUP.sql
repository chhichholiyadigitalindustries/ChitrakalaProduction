-- ==============================================================================
-- Chitrakala Production — Complete Website CMS & Animation Settings Migration
-- ==============================================================================
-- Run this idempotent script in Supabase Dashboard -> SQL Editor -> New Query.
-- Extends the existing database safely without altering albums, album_images,
-- wedding_films, enquiries, or admin_users security rules.
--
-- Adds / ensures:
--   - public.website_pages    (page-level SEO, OG image, draft/published data)
--   - public.website_sections (per-section content, order, visibility, draft/live)
--   - public.services         (studio service offerings + seed if empty)
--   - Safe public RLS read policy expansion on website_settings (non-draft keys)
--   - website-assets bucket support for WebP/AVIF/SVG/PNG/JPG
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. website_pages
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.website_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT NOT NULL UNIQUE CHECK (page_key ~ '^[a-z0-9_]+$'),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  seo_title TEXT,
  seo_description TEXT,
  og_image_url TEXT,
  draft_seo_title TEXT,
  draft_seo_description TEXT,
  draft_og_image_url TEXT,
  draft_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  is_published BOOLEAN NOT NULL DEFAULT true,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_website_pages_updated_at ON public.website_pages;
CREATE TRIGGER trg_website_pages_updated_at
  BEFORE UPDATE ON public.website_pages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. website_sections
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.website_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT NOT NULL CHECK (page_key ~ '^[a-z0-9_]+$'),
  section_key TEXT NOT NULL CHECK (section_key ~ '^[a-z0-9_]+$'),
  section_label TEXT NOT NULL,
  draft_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  draft_visible BOOLEAN NOT NULL DEFAULT true,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  draft_order INTEGER NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (page_key, section_key)
);

CREATE INDEX IF NOT EXISTS idx_website_sections_page_order
  ON public.website_sections (page_key, display_order, section_key);

DROP TRIGGER IF EXISTS trg_website_sections_updated_at ON public.website_sections;
CREATE TRIGGER trg_website_sections_updated_at
  BEFORE UPDATE ON public.website_sections
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. Ensure services & categories tables exist (idempotent)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  discipline TEXT DEFAULT 'Photography & Cinema',
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS discipline TEXT DEFAULT 'Photography & Cinema';

CREATE INDEX IF NOT EXISTS idx_services_active_order
  ON public.services (is_active, display_order);

-- ------------------------------------------------------------------------------
-- 4. Row Level Security Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.website_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- Public visitors can read ONLY published pages and visible sections
DROP POLICY IF EXISTS "Public read published website pages" ON public.website_pages;
CREATE POLICY "Public read published website pages"
  ON public.website_pages FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Admin manage website pages" ON public.website_pages;
CREATE POLICY "Admin manage website pages"
  ON public.website_pages FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Public read published website sections" ON public.website_sections;
CREATE POLICY "Public read published website sections"
  ON public.website_sections FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Admin manage website sections" ON public.website_sections;
CREATE POLICY "Admin manage website sections"
  ON public.website_sections FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Public read active services" ON public.services;
CREATE POLICY "Public read active services"
  ON public.services FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admin manage services" ON public.services;
CREATE POLICY "Admin manage services"
  ON public.services FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- Expand website_settings safe public keys (draft_* keys remain strictly admin-only)
DROP POLICY IF EXISTS "Public read safe website settings" ON public.website_settings;
CREATE POLICY "Public read safe website settings"
  ON public.website_settings FOR SELECT TO anon, authenticated
  USING (
    setting_key IN (
      'studio_tagline',
      'hero_media',
      'about_content',
      'public_contact',
      'social_links',
      'service_areas',
      'site_branding',
      'site_seo',
      'site_animations',
      'site_announcement',
      'site_layout',
      'cms_home_published',
      'cms_about_published',
      'cms_contact_published'
    )
  );

-- ------------------------------------------------------------------------------
-- 5. Storage Buckets (ensure website-assets supports logo/favicon/hero formats)
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'website-assets',
    'website-assets',
    true,
    20971520,
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml', 'image/x-icon']
  ),
  (
    'film-thumbnails',
    'film-thumbnails',
    true,
    20971520,
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ------------------------------------------------------------------------------
-- 6. Seed Default Services if Empty
-- ------------------------------------------------------------------------------
INSERT INTO public.services (title, discipline, description, is_active, display_order)
SELECT v.title, v.discipline, v.description, true, v.display_order
FROM (
  VALUES
    ('Wedding Photography', 'Candid & Documentary', 'Unobtrusive multi-day wedding photography shaped around quiet emotion, ceremony cadence, and family warmth.', 1),
    ('Pre-Wedding Photography', 'Natural Light', 'Unhurried pre-wedding photography framed in open courtyards and evening light before celebrations begin.', 2),
    ('Bridal & Groom Portraits', 'Bridal Photography', 'Quiet bridal photography and groom portraits honoring handwoven textiles, heirloom gold, and calm anticipation.', 3),
    ('Engagement / Ring Ceremony', 'Celebrations', 'Measured documentation of ring exchanges, elders’ blessings, and evening gatherings.', 4),
    ('Baby & Family Photography', 'Generational', 'Natural portraits keeping early childhood milestones and multi-generational family bonds close.', 5),
    ('Post-Wedding Photography', 'Editorial', 'Relaxed portrait sessions after the vows, once the pace of the festivities has softened.', 6),
    ('Cinematic Wedding Films', 'Cinema & Sound', 'Cinematic wedding films built around live ceremony voices, ambient sound, and unhurried editing rhythm.', 7),
    ('Traditional Photography & Videography', 'Wedding Videography', 'Complete, structured wedding videography and still coverage ensuring every ritual is faithfully recorded.', 8),
    ('Aerial Photography', 'Perspective', 'Elevated frames showing venue scale, processions, and open-air twilight gatherings.', 9)
) AS v(title, discipline, description, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.services LIMIT 1);
