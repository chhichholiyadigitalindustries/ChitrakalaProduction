-- ==============================================================================
-- Chitrakala Production — Step 11 Database Integrity, Status Sync & 3-Film Limit
-- Migration: 007_step11_database_integrity.sql
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. admin_users: ensure user_id cleanly populates if id is supplied from auth
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 2. albums: add wedding_date, location, cover_image_path, status (draft|published)
--    and sync bidirectionally with existing event_date/event_location/cover/is_published
-- ------------------------------------------------------------------------------
ALTER TABLE public.albums
  ADD COLUMN IF NOT EXISTS wedding_date DATE,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS cover_image_path TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft';

ALTER TABLE public.albums DROP CONSTRAINT IF EXISTS albums_status_check;
ALTER TABLE public.albums
  ADD CONSTRAINT albums_status_check CHECK (status IN ('draft', 'published'));

ALTER TABLE public.albums ALTER COLUMN category SET DEFAULT 'Weddings';

UPDATE public.albums
SET
  wedding_date = COALESCE(wedding_date, event_date),
  location = COALESCE(location, event_location),
  cover_image_path = COALESCE(cover_image_path, cover_storage_path, cover_image),
  status = CASE WHEN is_published THEN 'published' ELSE 'draft' END;

CREATE INDEX IF NOT EXISTS idx_albums_status_created
  ON public.albums (status, created_at DESC);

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

-- Ensure both `is_published = true` and `status = 'published'` check 5-10 photos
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

-- ------------------------------------------------------------------------------
-- 3. album_images: add image_path, image_alt synced with storage_path/image_url/image_title
-- ------------------------------------------------------------------------------
ALTER TABLE public.album_images
  ADD COLUMN IF NOT EXISTS image_path TEXT,
  ADD COLUMN IF NOT EXISTS image_alt TEXT;

ALTER TABLE public.album_images ALTER COLUMN image_url DROP NOT NULL;

UPDATE public.album_images
SET
  image_path = COALESCE(image_path, storage_path, image_url),
  image_alt = COALESCE(image_alt, image_title);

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
    RAISE EXCEPTION 'album_images requires a non-empty image_path or image_url.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_album_images_sync_fields ON public.album_images;
CREATE TRIGGER trg_album_images_sync_fields
  BEFORE INSERT OR UPDATE ON public.album_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_album_image_fields();

-- ------------------------------------------------------------------------------
-- 4. wedding_films: add film_type (teaser|highlights), video_path, thumbnail_path,
--    status (draft|published), and enforce max 3 published films database-side
-- ------------------------------------------------------------------------------
ALTER TABLE public.wedding_films
  ADD COLUMN IF NOT EXISTS video_path TEXT,
  ADD COLUMN IF NOT EXISTS thumbnail_path TEXT,
  ADD COLUMN IF NOT EXISTS film_type TEXT NOT NULL DEFAULT 'highlights',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft';

ALTER TABLE public.wedding_films ALTER COLUMN video_url DROP NOT NULL;
ALTER TABLE public.wedding_films ALTER COLUMN category SET DEFAULT 'Wedding Highlights';
ALTER TABLE public.wedding_films ALTER COLUMN slug DROP NOT NULL;

ALTER TABLE public.wedding_films DROP CONSTRAINT IF EXISTS wedding_films_film_type_check;
ALTER TABLE public.wedding_films
  ADD CONSTRAINT wedding_films_film_type_check CHECK (film_type IN ('teaser', 'highlights'));

ALTER TABLE public.wedding_films DROP CONSTRAINT IF EXISTS wedding_films_status_check;
ALTER TABLE public.wedding_films
  ADD CONSTRAINT wedding_films_status_check CHECK (status IN ('draft', 'published'));

UPDATE public.wedding_films
SET
  video_path = COALESCE(video_path, video_storage_path, video_url),
  thumbnail_path = COALESCE(thumbnail_path, thumbnail_storage_path, thumbnail_url),
  film_type = CASE WHEN lower(category) LIKE '%teaser%' THEN 'teaser' ELSE 'highlights' END,
  status = CASE WHEN is_published THEN 'published' ELSE 'draft' END;

CREATE INDEX IF NOT EXISTS idx_wedding_films_status_order
  ON public.wedding_films (status, display_order, created_at DESC);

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
    RAISE EXCEPTION 'wedding_films requires a non-empty video_path or video_url.';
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

-- ------------------------------------------------------------------------------
-- 5. enquiries: add `name` synced with `customer_name`, make email & event_type optional
-- ------------------------------------------------------------------------------
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS name TEXT;

ALTER TABLE public.enquiries ALTER COLUMN customer_name DROP NOT NULL;
ALTER TABLE public.enquiries ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.enquiries ALTER COLUMN event_type DROP NOT NULL;

ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_email_check;
ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_email_optional_check
  CHECK (email IS NULL OR trim(email) = '' OR email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$');

UPDATE public.enquiries
SET name = COALESCE(name, customer_name)
WHERE name IS NULL;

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

DROP POLICY IF EXISTS "Public submit enquiries" ON public.enquiries;
CREATE POLICY "Public submit enquiries"
  ON public.enquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND char_length(trim(COALESCE(name, customer_name, ''))) >= 2
    AND char_length(regexp_replace(phone, '\D', '', 'g')) >= 10
    AND (email IS NULL OR trim(email) = '' OR email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$')
    AND char_length(trim(message)) >= 10
  );
