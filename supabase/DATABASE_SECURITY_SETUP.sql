-- ==============================================================================
-- Chitrakala Production — Step 11 Minimal Database & RLS Security Setup
-- ==============================================================================
-- Run this complete script in Supabase Dashboard -> SQL Editor -> New Query.
--
-- Creates & secures the 6 core tables with NO fake demo data and NO auto-created
-- admin users:
--   A. admin_users       (UUID, role: SUPER_ADMIN | ADMIN, is_active, created_at)
--   B. albums            (UUID, title, couple_names, wedding_date, location,
--                         description, cover_image_path, slug, is_featured,
--                         status: draft | published, created_at, updated_at)
--   C. album_images      (UUID, album_id FK, image_path, image_alt, display_order,
--                         created_at; DB triggers enforce max 10 photos/album &
--                         5-10 photos required to publish)
--   D. wedding_films     (UUID, title, description, video_path, thumbnail_path,
--                         film_type: teaser | highlights, display_order,
--                         status: draft | published, created_at, updated_at;
--                         DB trigger limits published videos to max 3)
--   E. enquiries         (UUID, name, phone, email optional, event_date optional,
--                         message, status: new | contacted | closed, created_at)
--   F. website_settings  (UUID, setting_key unique, setting_value JSONB, updated_at)
--
-- Also preserves compatibility columns queried by existing frontend services
-- (`user_id`, `is_published`, `image_url`, `video_url`, `customer_name`, etc.)
-- automatically via lightweight BEFORE INSERT/UPDATE sync triggers.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ==============================================================================
-- A. admin_users
-- ==============================================================================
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

CREATE OR REPLACE FUNCTION public.sync_admin_user_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    NEW.user_id := NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_users_sync_user_id ON public.admin_users;
CREATE TRIGGER trg_admin_users_sync_user_id
  BEFORE INSERT ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_admin_user_id();

-- Server-side security-definer helpers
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
    WHERE (au.user_id = auth.uid() OR au.id = auth.uid())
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
    WHERE (au.user_id = auth.uid() OR au.id = auth.uid())
      AND au.is_active = true
      AND au.role = 'SUPER_ADMIN'
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- ==============================================================================
-- B. albums
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  couple_names TEXT,
  wedding_date DATE,
  event_date DATE,
  location TEXT,
  event_location TEXT,
  description TEXT,
  cover_image_path TEXT,
  cover_image TEXT,
  cover_storage_path TEXT,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  category TEXT NOT NULL DEFAULT 'Weddings',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_published BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_albums_status_created
  ON public.albums (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_albums_published_order
  ON public.albums (is_published, display_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_albums_featured
  ON public.albums (is_featured, is_published)
  WHERE is_featured = true AND is_published = true;

DROP TRIGGER IF EXISTS trg_albums_updated_at ON public.albums;
CREATE TRIGGER trg_albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_albums_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'published' OR NEW.is_published = true THEN
      NEW.status := 'published';
      NEW.is_published := true;
    ELSE
      NEW.status := 'draft';
      NEW.is_published := false;
    END IF;
  ELSE
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.is_published := (NEW.status = 'published');
    ELSIF NEW.is_published IS DISTINCT FROM OLD.is_published THEN
      NEW.status := CASE WHEN NEW.is_published THEN 'published' ELSE 'draft' END;
    END IF;
  END IF;

  NEW.wedding_date := COALESCE(NEW.wedding_date, NEW.event_date);
  NEW.event_date := COALESCE(NEW.event_date, NEW.wedding_date);
  NEW.location := COALESCE(NEW.location, NEW.event_location);
  NEW.event_location := COALESCE(NEW.event_location, NEW.location);
  NEW.cover_image_path := COALESCE(NEW.cover_image_path, NEW.cover_storage_path, NEW.cover_image);
  NEW.cover_storage_path := COALESCE(NEW.cover_storage_path, NEW.cover_image_path);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_albums_sync_fields ON public.albums;
CREATE TRIGGER trg_albums_sync_fields
  BEFORE INSERT OR UPDATE ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_albums_fields();

-- ==============================================================================
-- C. album_images (max 10 photos/album, min 5 to publish)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.album_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  image_path TEXT NOT NULL CHECK (char_length(trim(image_path)) > 0),
  image_url TEXT,
  storage_path TEXT,
  image_alt TEXT,
  image_title TEXT,
  image_description TEXT,
  aspect_ratio TEXT NOT NULL DEFAULT '4/5' CHECK (aspect_ratio IN ('4/5', '3/2', '16/9')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_album_images_album_order
  ON public.album_images (album_id, display_order, created_at);

CREATE OR REPLACE FUNCTION public.sync_album_image_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.image_path := COALESCE(NULLIF(trim(NEW.image_path), ''), NULLIF(trim(NEW.storage_path), ''), NULLIF(trim(NEW.image_url), ''));
  NEW.image_url := COALESCE(NULLIF(trim(NEW.image_url), ''), NEW.image_path);
  NEW.storage_path := COALESCE(NULLIF(trim(NEW.storage_path), ''), NEW.image_path);
  NEW.image_alt := COALESCE(NULLIF(trim(NEW.image_alt), ''), NULLIF(trim(NEW.image_title), ''));
  NEW.image_title := COALESCE(NULLIF(trim(NEW.image_title), ''), NEW.image_alt);

  IF NEW.image_path IS NULL THEN
    RAISE EXCEPTION 'album_images requires a non-empty image_path.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_album_images_sync_fields ON public.album_images;
CREATE TRIGGER trg_album_images_sync_fields
  BEFORE INSERT OR UPDATE ON public.album_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_album_image_fields();

CREATE OR REPLACE FUNCTION public.enforce_album_max_10_images()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  existing_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO existing_count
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
  IF NEW.is_published = true OR NEW.status = 'published' THEN
    SELECT COUNT(*)
    INTO photo_count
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
  BEFORE INSERT OR UPDATE OF is_published, status ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_published_album_photo_range();

CREATE OR REPLACE FUNCTION public.sync_published_album_after_image_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  remaining_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO remaining_count
  FROM public.album_images
  WHERE album_id = OLD.album_id;

  IF remaining_count < 5 THEN
    UPDATE public.albums
    SET is_published = false, status = 'draft'
    WHERE id = OLD.album_id
      AND (is_published = true OR status = 'published');
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_album_images_unpublish_below_5 ON public.album_images;
CREATE TRIGGER trg_album_images_unpublish_below_5
  AFTER DELETE ON public.album_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_published_album_after_image_delete();

-- ==============================================================================
-- D. wedding_films (published video collection limited to 3 videos)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wedding_films (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  slug TEXT UNIQUE CHECK (slug IS NULL OR slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT,
  couple_names TEXT,
  video_path TEXT NOT NULL CHECK (char_length(trim(video_path)) > 0),
  video_url TEXT,
  video_storage_path TEXT,
  thumbnail_path TEXT,
  thumbnail_url TEXT,
  thumbnail_storage_path TEXT,
  film_type TEXT NOT NULL DEFAULT 'highlights' CHECK (film_type IN ('teaser', 'highlights')),
  category TEXT NOT NULL DEFAULT 'Wedding Highlights',
  album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_published BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_wedding_films_status_order
  ON public.wedding_films (status, display_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wedding_films_published_order
  ON public.wedding_films (is_published, display_order, created_at DESC);

DROP TRIGGER IF EXISTS trg_wedding_films_updated_at ON public.wedding_films;
CREATE TRIGGER trg_wedding_films_updated_at
  BEFORE UPDATE ON public.wedding_films
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_wedding_film_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'published' OR NEW.is_published = true THEN
      NEW.status := 'published';
      NEW.is_published := true;
    ELSE
      NEW.status := 'draft';
      NEW.is_published := false;
    END IF;
  ELSE
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.is_published := (NEW.status = 'published');
    ELSIF NEW.is_published IS DISTINCT FROM OLD.is_published THEN
      NEW.status := CASE WHEN NEW.is_published THEN 'published' ELSE 'draft' END;
    END IF;
  END IF;

  NEW.video_path := COALESCE(NULLIF(trim(NEW.video_path), ''), NULLIF(trim(NEW.video_storage_path), ''), NULLIF(trim(NEW.video_url), ''));
  NEW.video_url := COALESCE(NULLIF(trim(NEW.video_url), ''), NEW.video_path);
  NEW.video_storage_path := COALESCE(NULLIF(trim(NEW.video_storage_path), ''), NEW.video_path);

  IF NEW.video_path IS NULL THEN
    RAISE EXCEPTION 'wedding_films requires a non-empty video_path.';
  END IF;

  NEW.thumbnail_path := COALESCE(NULLIF(trim(NEW.thumbnail_path), ''), NULLIF(trim(NEW.thumbnail_storage_path), ''), NULLIF(trim(NEW.thumbnail_url), ''));
  NEW.thumbnail_url := COALESCE(NULLIF(trim(NEW.thumbnail_url), ''), NEW.thumbnail_path);
  NEW.thumbnail_storage_path := COALESCE(NULLIF(trim(NEW.thumbnail_storage_path), ''), NEW.thumbnail_path);

  IF NEW.slug IS NULL OR trim(NEW.slug) = '' THEN
    NEW.slug := regexp_replace(lower(trim(NEW.title)), '[^a-z0-9]+', '-', 'g');
    NEW.slug := trim(BOTH '-' FROM NEW.slug) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_wedding_films_sync_fields ON public.wedding_films;
CREATE TRIGGER trg_wedding_films_sync_fields
  BEFORE INSERT OR UPDATE ON public.wedding_films
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_wedding_film_fields();

CREATE OR REPLACE FUNCTION public.enforce_max_3_published_wedding_films()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  published_count INTEGER;
BEGIN
  IF NEW.is_published = true OR NEW.status = 'published' THEN
    SELECT COUNT(*)
    INTO published_count
    FROM public.wedding_films
    WHERE id <> NEW.id
      AND (is_published = true OR status = 'published');

    IF published_count >= 3 THEN
      RAISE EXCEPTION 'Published wedding films are limited to a maximum of 3 videos.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_wedding_films_max_3_published ON public.wedding_films;
CREATE TRIGGER trg_wedding_films_max_3_published
  BEFORE INSERT OR UPDATE OF is_published, status ON public.wedding_films
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_max_3_published_wedding_films();

-- ==============================================================================
-- E. enquiries
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  customer_name TEXT,
  phone TEXT NOT NULL CHECK (char_length(regexp_replace(phone, '\D', '', 'g')) >= 10),
  email TEXT CHECK (email IS NULL OR trim(email) = '' OR email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  event_type TEXT,
  event_date DATE,
  event_location TEXT,
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed', 'confirmed', 'booked', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status_created
  ON public.enquiries (status, created_at DESC);

CREATE OR REPLACE FUNCTION public.sync_enquiry_name()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  resolved_name TEXT;
BEGIN
  resolved_name := COALESCE(NULLIF(trim(NEW.name), ''), NULLIF(trim(NEW.customer_name), ''));
  IF resolved_name IS NULL OR char_length(resolved_name) < 2 THEN
    RAISE EXCEPTION 'Enquiry name must contain at least 2 characters.';
  END IF;
  NEW.name := resolved_name;
  NEW.customer_name := resolved_name;
  IF NEW.email IS NOT NULL AND trim(NEW.email) = '' THEN
    NEW.email := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enquiries_sync_name ON public.enquiries;
CREATE TRIGGER trg_enquiries_sync_name
  BEFORE INSERT OR UPDATE ON public.enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_enquiry_name();

-- ==============================================================================
-- F. website_settings
-- ==============================================================================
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

-- ==============================================================================
-- Enable Row Level Security on ALL 6 Tables & Apply Policies
-- ==============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_films ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;

-- admin_users (ZERO public access)
DROP POLICY IF EXISTS "Admin read own active profile" ON public.admin_users;
CREATE POLICY "Admin read own active profile"
  ON public.admin_users FOR SELECT TO authenticated
  USING ((auth.uid() = user_id OR auth.uid() = id) AND is_active = true);

DROP POLICY IF EXISTS "Super admin manage admin users" ON public.admin_users;
CREATE POLICY "Super admin manage admin users"
  ON public.admin_users FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- albums
DROP POLICY IF EXISTS "Public read published albums" ON public.albums;
CREATE POLICY "Public read published albums"
  ON public.albums FOR SELECT TO anon, authenticated
  USING (status = 'published' OR is_published = true);

DROP POLICY IF EXISTS "Admin manage albums" ON public.albums;
CREATE POLICY "Admin manage albums"
  ON public.albums FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- album_images
DROP POLICY IF EXISTS "Public read published album images" ON public.album_images;
CREATE POLICY "Public read published album images"
  ON public.album_images FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.albums a
      WHERE a.id = album_images.album_id
        AND (a.status = 'published' OR a.is_published = true)
    )
  );

DROP POLICY IF EXISTS "Admin manage album images" ON public.album_images;
CREATE POLICY "Admin manage album images"
  ON public.album_images FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- wedding_films
DROP POLICY IF EXISTS "Public read published wedding films" ON public.wedding_films;
CREATE POLICY "Public read published wedding films"
  ON public.wedding_films FOR SELECT TO anon, authenticated
  USING (status = 'published' OR is_published = true);

DROP POLICY IF EXISTS "Admin manage wedding films" ON public.wedding_films;
CREATE POLICY "Admin manage wedding films"
  ON public.wedding_films FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- enquiries (Public INSERT only; zero public SELECT/UPDATE/DELETE)
DROP POLICY IF EXISTS "Public submit enquiries" ON public.enquiries;
CREATE POLICY "Public submit enquiries"
  ON public.enquiries FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND char_length(trim(COALESCE(name, customer_name, ''))) >= 2
    AND char_length(regexp_replace(phone, '\D', '', 'g')) >= 10
    AND (email IS NULL OR trim(email) = '' OR email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$')
    AND char_length(trim(message)) >= 10
  );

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

-- website_settings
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

DROP POLICY IF EXISTS "Admin manage website settings" ON public.website_settings;
CREATE POLICY "Admin manage website settings"
  ON public.website_settings FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- ==============================================================================
-- Post-Execution Verification Query (runs cleanly at end of SQL Editor execution)
-- ==============================================================================
SELECT
  t.tablename,
  t.rowsecurity AS rls_enabled,
  (SELECT COUNT(*) FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = t.tablename) AS policy_count,
  (SELECT COUNT(*) FROM pg_indexes i WHERE i.schemaname = 'public' AND i.tablename = t.tablename) AS index_count
FROM pg_tables t
WHERE t.schemaname = 'public'
  AND t.tablename IN ('admin_users', 'albums', 'album_images', 'wedding_films', 'enquiries', 'website_settings')
ORDER BY t.tablename;
