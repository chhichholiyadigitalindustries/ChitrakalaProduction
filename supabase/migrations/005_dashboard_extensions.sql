-- ==============================================================================
-- Chitrakala Production — Admin Dashboard Schema Extensions
-- Migration: 005_dashboard_extensions.sql
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Categories table for dynamic Album & Film categories
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  scope TEXT NOT NULL DEFAULT 'album' CHECK (scope IN ('album', 'film')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_categories_scope_order
  ON public.categories (scope, is_active, display_order);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admin manage categories" ON public.categories;
CREATE POLICY "Admin manage categories"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- Seed default portfolio & film categories
INSERT INTO public.categories (name, slug, scope, display_order, is_active)
VALUES
  ('Weddings', 'weddings', 'album', 1, true),
  ('Pre-Weddings', 'pre-weddings', 'album', 2, true),
  ('Engagements', 'engagements', 'album', 3, true),
  ('Bridal Portraits', 'bridal-portraits', 'album', 4, true),
  ('Groom Portraits', 'groom-portraits', 'album', 5, true),
  ('Baby & Family', 'baby-and-family', 'album', 6, true),
  ('Wedding Highlights', 'wedding-highlights', 'film', 1, true),
  ('Wedding Teasers', 'wedding-teasers', 'film', 2, true),
  ('Pre-Wedding Films', 'pre-wedding-films', 'film', 3, true),
  ('Cinematic Stories', 'cinematic-stories', 'film', 4, true)
ON CONFLICT (slug) DO NOTHING;

-- Relax static CHECK constraints on albums.category & wedding_films.category
-- so administrator-managed categories work dynamically.
ALTER TABLE public.albums DROP CONSTRAINT IF EXISTS albums_category_check;
ALTER TABLE public.wedding_films DROP CONSTRAINT IF EXISTS wedding_films_category_check;

-- Prevent deleting a category that is still referenced by albums or films
CREATE OR REPLACE FUNCTION public.prevent_referenced_category_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.scope = 'album' AND EXISTS (
    SELECT 1 FROM public.albums WHERE category = OLD.name
  ) THEN
    RAISE EXCEPTION 'Cannot delete category "%" because existing albums reference it.', OLD.name;
  END IF;

  IF OLD.scope = 'film' AND EXISTS (
    SELECT 1 FROM public.wedding_films WHERE category = OLD.name
  ) THEN
    RAISE EXCEPTION 'Cannot delete category "%" because existing films reference it.', OLD.name;
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_referenced_category_delete ON public.categories;
CREATE TRIGGER trg_prevent_referenced_category_delete
  BEFORE DELETE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_referenced_category_delete();

-- ------------------------------------------------------------------------------
-- 2. Extend album_images with is_featured flag
-- ------------------------------------------------------------------------------
ALTER TABLE public.album_images
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;

-- ------------------------------------------------------------------------------
-- 3. Link wedding_films to optional album_id
-- ------------------------------------------------------------------------------
ALTER TABLE public.wedding_films
  ADD COLUMN IF NOT EXISTS album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_wedding_films_album_id
  ON public.wedding_films (album_id);

-- ------------------------------------------------------------------------------
-- 4. Support confirmed & closed statuses on enquiries
-- ------------------------------------------------------------------------------
ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_status_check;
ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_status_check
  CHECK (status IN ('new', 'contacted', 'confirmed', 'closed', 'booked', 'archived'));

-- ------------------------------------------------------------------------------
-- 5. Expand safe public website_settings allowlist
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
      'about_content',
      'public_contact',
      'social_links',
      'service_areas'
    )
  );
