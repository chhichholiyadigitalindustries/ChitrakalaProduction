-- ==============================================================================
-- Chitrakala Production — Complete Idempotent Supabase Backend Setup
-- ==============================================================================
-- Run this single script in Supabase Dashboard -> SQL Editor -> New Query.
-- Includes:
--   - All tables: albums, album_images, wedding_films, services, enquiries,
--     website_settings, admin_users, categories
--   - Strict Row Level Security (RLS) policies & role verification helpers
--   - 5 Storage Buckets & authenticated admin storage policies
--   - 5 to 10 photo limits per album triggers
--   - Verified initial studio services seed (safe & idempotent)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. Core Tables
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  couple_names TEXT,
  description TEXT,
  event_date DATE,
  event_location TEXT,
  category TEXT NOT NULL,
  cover_image TEXT,
  cover_storage_path TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.albums DROP CONSTRAINT IF EXISTS albums_category_check;

CREATE INDEX IF NOT EXISTS idx_albums_published_order
  ON public.albums (is_published, display_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_albums_category_published
  ON public.albums (category, is_published, display_order);

CREATE INDEX IF NOT EXISTS idx_albums_featured
  ON public.albums (is_featured, is_published)
  WHERE is_featured = true AND is_published = true;

DROP TRIGGER IF EXISTS trg_albums_updated_at ON public.albums;
CREATE TRIGGER trg_albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.album_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID REFERENCES public.albums(id) ON DELETE CASCADE,
  category TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  image_url TEXT NOT NULL CHECK (char_length(trim(image_url)) > 0),
  storage_path TEXT,
  image_title TEXT,
  image_description TEXT,
  aspect_ratio TEXT NOT NULL DEFAULT '4/5' CHECK (aspect_ratio IN ('4/5', '3/2', '16/9')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.album_images
  ALTER COLUMN album_id DROP NOT NULL;

ALTER TABLE public.album_images
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_album_images_category_published_order
  ON public.album_images (category, is_published, display_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_album_images_album_order
  ON public.album_images (album_id, display_order, created_at);

CREATE TABLE IF NOT EXISTS public.wedding_films (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT,
  couple_names TEXT,
  category TEXT NOT NULL,
  thumbnail_url TEXT,
  thumbnail_storage_path TEXT,
  video_url TEXT NOT NULL CHECK (char_length(trim(video_url)) > 0),
  video_storage_path TEXT,
  album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.wedding_films DROP CONSTRAINT IF EXISTS wedding_films_category_check;
ALTER TABLE public.wedding_films
  ADD COLUMN IF NOT EXISTS album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_wedding_films_published_order
  ON public.wedding_films (is_published, display_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wedding_films_category_published
  ON public.wedding_films (category, is_published, display_order);

CREATE INDEX IF NOT EXISTS idx_wedding_films_album_id
  ON public.wedding_films (album_id);

DROP TRIGGER IF EXISTS trg_wedding_films_updated_at ON public.wedding_films;
CREATE TRIGGER trg_wedding_films_updated_at
  BEFORE UPDATE ON public.wedding_films
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_services_active_order
  ON public.services (is_active, display_order);

CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  phone TEXT NOT NULL CHECK (char_length(regexp_replace(phone, '\D', '', 'g')) >= 10),
  email TEXT NOT NULL CHECK (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  event_type TEXT NOT NULL CHECK (char_length(trim(event_type)) >= 2),
  event_date DATE,
  event_location TEXT,
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_status_check;
ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_status_check
  CHECK (status IN ('new', 'contacted', 'confirmed', 'closed', 'booked', 'archived'));

CREATE INDEX IF NOT EXISTS idx_enquiries_status_created
  ON public.enquiries (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.website_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE CHECK (setting_key ~ '^[a-z0-9_]+$'),
  setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_website_settings_updated_at ON public.website_settings;
CREATE TRIGGER trg_website_settings_updated_at
  BEFORE UPDATE ON public.website_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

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

CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE CHECK (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  role TEXT NOT NULL DEFAULT 'ADMIN' CHECK (role IN ('SUPER_ADMIN', 'ADMIN')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_admin_users_active_lookup
  ON public.admin_users (user_id, is_active, role);

-- ------------------------------------------------------------------------------
-- 2. Admin Authorization Helper Functions
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.is_active = true
      AND au.role IN ('SUPER_ADMIN', 'ADMIN')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.is_active = true
      AND au.role = 'SUPER_ADMIN'
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- ------------------------------------------------------------------------------
-- 3. Row Level Security (RLS) Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_films ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Public read / insert policies
DROP POLICY IF EXISTS "Public read published albums" ON public.albums;
CREATE POLICY "Public read published albums"
  ON public.albums FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Public read published album images" ON public.album_images;
CREATE POLICY "Public read published album images"
  ON public.album_images FOR SELECT TO anon, authenticated
  USING (
    (
      album_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.albums a
        WHERE a.id = album_images.album_id AND a.is_published = true
      )
    )
    OR (
      album_id IS NULL
      AND is_published = true
      AND category IS NOT NULL
    )
  );

DROP POLICY IF EXISTS "Public read published wedding films" ON public.wedding_films;
CREATE POLICY "Public read published wedding films"
  ON public.wedding_films FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Public read active services" ON public.services;
CREATE POLICY "Public read active services"
  ON public.services FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Public submit enquiries" ON public.enquiries;
CREATE POLICY "Public submit enquiries"
  ON public.enquiries FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND char_length(trim(customer_name)) >= 2
    AND char_length(regexp_replace(phone, '\D', '', 'g')) >= 10
    AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
    AND char_length(trim(event_type)) >= 2
    AND char_length(trim(message)) >= 10
  );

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
      'service_areas'
    )
  );

-- Authenticated active admin policies
DROP POLICY IF EXISTS "Admin read own active profile" ON public.admin_users;
CREATE POLICY "Admin read own active profile"
  ON public.admin_users FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND is_active = true);

DROP POLICY IF EXISTS "Super admin manage admin users" ON public.admin_users;
CREATE POLICY "Super admin manage admin users"
  ON public.admin_users FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Admin manage albums" ON public.albums;
CREATE POLICY "Admin manage albums"
  ON public.albums FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage album images" ON public.album_images;
CREATE POLICY "Admin manage album images"
  ON public.album_images FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage wedding films" ON public.wedding_films;
CREATE POLICY "Admin manage wedding films"
  ON public.wedding_films FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage services" ON public.services;
CREATE POLICY "Admin manage services"
  ON public.services FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage website settings" ON public.website_settings;
CREATE POLICY "Admin manage website settings"
  ON public.website_settings FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage categories" ON public.categories;
CREATE POLICY "Admin manage categories"
  ON public.categories FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin read enquiries" ON public.enquiries;
CREATE POLICY "Admin read enquiries"
  ON public.enquiries FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admin update enquiries" ON public.enquiries;
CREATE POLICY "Admin update enquiries"
  ON public.enquiries FOR UPDATE TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin delete enquiries" ON public.enquiries;
CREATE POLICY "Admin delete enquiries"
  ON public.enquiries FOR DELETE TO authenticated
  USING (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- 4. Storage Buckets & Policies
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('wedding-photos', 'wedding-photos', true, 20971520, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
  ('wedding-covers', 'wedding-covers', true, 20971520, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
  ('wedding-videos', 'wedding-videos', true, 262144000, ARRAY['video/mp4', 'video/quicktime']),
  ('film-thumbnails', 'film-thumbnails', true, 20971520, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
  ('website-assets', 'website-assets', true, 20971520, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read portfolio storage objects" ON storage.objects;
CREATE POLICY "Public read portfolio storage objects"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('wedding-photos', 'wedding-covers', 'wedding-videos', 'film-thumbnails', 'website-assets'));

DROP POLICY IF EXISTS "Admin upload portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin upload portfolio storage objects"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_admin()
    AND bucket_id IN ('wedding-photos', 'wedding-covers', 'wedding-videos', 'film-thumbnails', 'website-assets')
  );

DROP POLICY IF EXISTS "Admin update portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin update portfolio storage objects"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    public.is_active_admin()
    AND bucket_id IN ('wedding-photos', 'wedding-covers', 'wedding-videos', 'film-thumbnails', 'website-assets')
  )
  WITH CHECK (
    public.is_active_admin()
    AND bucket_id IN ('wedding-photos', 'wedding-covers', 'wedding-videos', 'film-thumbnails', 'website-assets')
  );

DROP POLICY IF EXISTS "Admin delete portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin delete portfolio storage objects"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    public.is_active_admin()
    AND bucket_id IN ('wedding-photos', 'wedding-covers', 'wedding-videos', 'film-thumbnails', 'website-assets')
  );

-- ------------------------------------------------------------------------------
-- 5. Business Integrity Triggers (Categories & 5-10 Photo Limits)
-- ------------------------------------------------------------------------------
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

CREATE OR REPLACE FUNCTION public.enforce_album_max_10_images()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  existing_count INTEGER;
BEGIN
  IF NEW.album_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO existing_count
  FROM public.album_images
  WHERE album_id = NEW.album_id;

  IF existing_count >= 10 THEN
    RAISE EXCEPTION 'An album can contain at most 10 photographs.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_album_images_max_10 ON public.album_images;
CREATE TRIGGER trg_album_images_max_10
  BEFORE INSERT ON public.album_images
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_album_max_10_images();

CREATE OR REPLACE FUNCTION public.enforce_published_album_photo_range()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  photo_count INTEGER;
BEGIN
  IF NEW.is_published = true THEN
    SELECT COUNT(*) INTO photo_count
    FROM public.album_images
    WHERE album_id = NEW.id;

    IF photo_count < 5 OR photo_count > 10 THEN
      RAISE EXCEPTION 'A published album must have between 5 and 10 photographs (found %).', photo_count;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_albums_require_5_to_10_on_publish ON public.albums;
CREATE TRIGGER trg_albums_require_5_to_10_on_publish
  BEFORE INSERT OR UPDATE OF is_published ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_published_album_photo_range();

CREATE OR REPLACE FUNCTION public.sync_published_album_after_image_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  remaining_count INTEGER;
BEGIN
  IF OLD.album_id IS NULL THEN
    RETURN OLD;
  END IF;

  SELECT COUNT(*) INTO remaining_count
  FROM public.album_images
  WHERE album_id = OLD.album_id;

  IF remaining_count < 5 THEN
    UPDATE public.albums
    SET is_published = false
    WHERE id = OLD.album_id AND is_published = true;
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_album_images_unpublish_below_5 ON public.album_images;
CREATE TRIGGER trg_album_images_unpublish_below_5
  AFTER DELETE ON public.album_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_published_album_after_image_delete();

-- ------------------------------------------------------------------------------
-- 6. Default Categories & Idempotent Studio Services Seed
-- ------------------------------------------------------------------------------
INSERT INTO public.categories (name, slug, scope, display_order, is_active)
VALUES
  ('Wedding Photography', 'wedding-photography', 'album', 1, true),
  ('Pre-Wedding', 'pre-wedding', 'album', 2, true),
  ('Ring Ceremony', 'ring-ceremony', 'album', 3, true),
  ('Fashion Shoot', 'fashion-shoot', 'album', 4, true),
  ('Event Photography', 'event-photography', 'album', 5, true),
  ('Portrait Photography', 'portrait-photography', 'album', 6, true),
  ('Product Photography', 'product-photography', 'album', 7, true),
  ('Maternity Shoot', 'maternity-shoot', 'album', 8, true),
  ('Baby Shoot', 'baby-shoot', 'album', 9, true),
  ('Birthday Shoot', 'birthday-shoot', 'album', 10, true),
  ('Food Photography', 'food-photography', 'album', 11, true),
  ('Wedding Highlights', 'wedding-highlights', 'film', 1, true),
  ('Wedding Teasers', 'wedding-teasers', 'film', 2, true),
  ('Pre-Wedding Films', 'pre-wedding-films', 'film', 3, true),
  ('Cinematic Stories', 'cinematic-stories', 'film', 4, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.services (title, description, is_active, display_order)
SELECT v.title, v.description, true, v.display_order
FROM (
  VALUES
    ('Wedding Photography', 'Unobtrusive multi-day wedding photography shaped around quiet emotion, ceremony cadence, and family warmth.', 1),
    ('Pre-Wedding Photography', 'Unhurried pre-wedding photography framed in open courtyards and evening light before celebrations begin.', 2),
    ('Bridal & Groom Portraits', 'Quiet bridal photography and groom portraits honoring handwoven textiles, heirloom gold, and calm anticipation.', 3),
    ('Engagement / Ring Ceremony', 'Measured documentation of ring exchanges, elders'' blessings, and evening gatherings.', 4),
    ('Baby & Family Photography', 'Natural portraits keeping early childhood milestones and multi-generational family bonds close.', 5),
    ('Post-Wedding Photography', 'Relaxed portrait sessions after the vows, once the pace of the festivities has softened.', 6),
    ('Cinematic Wedding Films', 'Cinematic wedding films built around live ceremony voices, ambient sound, and unhurried editing rhythm.', 7),
    ('Traditional Photography & Videography', 'Complete, structured wedding videography and still coverage ensuring every ritual is faithfully recorded.', 8),
    ('Aerial Photography', 'Elevated frames showing venue scale, processions, and open-air twilight gatherings.', 9)
) AS v(title, description, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.services s WHERE s.title = v.title
);
