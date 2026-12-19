-- ==============================================================================
-- Chitrakala Production — 11 Photography Categories & Category-Wise Gallery
-- Migration: 009_photography_categories_and_gallery.sql
--
-- Safe, additive, non-destructive migration:
-- 1. Deactivates unused legacy album categories while preserving any referenced ones.
-- 2. Seeds the 11 photography categories in `public.categories` (scope = 'album').
-- 3. Extends `public.album_images` so administrators can upload multiple photos
--    directly into any category (or attach them to multi-plate wedding albums)
--    without relaxing RLS or weakening wedding album 5-10 photo rules.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend `public.album_images` for direct category uploads
-- ------------------------------------------------------------------------------
ALTER TABLE public.album_images
  ALTER COLUMN album_id DROP NOT NULL;

ALTER TABLE public.album_images
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_album_images_category_published_order
  ON public.album_images (category, is_published, display_order, created_at DESC);

-- Backfill category on existing album-linked rows where category is NULL
UPDATE public.album_images ai
SET category = a.category
FROM public.albums a
WHERE ai.album_id = a.id
  AND ai.category IS NULL;

-- ------------------------------------------------------------------------------
-- 2. Keep metadata/category sync trigger compatible with both album & category photos
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_album_image_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  parent_category TEXT;
BEGIN
  NEW.image_path := COALESCE(
    NULLIF(trim(NEW.image_path), ''),
    NULLIF(trim(NEW.storage_path), ''),
    NULLIF(trim(NEW.image_url), '')
  );
  NEW.image_url := COALESCE(NULLIF(trim(NEW.image_url), ''), NEW.image_path);
  NEW.storage_path := COALESCE(NULLIF(trim(NEW.storage_path), ''), NEW.image_path);
  NEW.image_alt := COALESCE(NULLIF(trim(NEW.image_alt), ''), NULLIF(trim(NEW.image_title), ''));
  NEW.image_title := COALESCE(NULLIF(trim(NEW.image_title), ''), NEW.image_alt);
  NEW.category := NULLIF(trim(NEW.category), '');

  IF NEW.album_id IS NOT NULL AND NEW.category IS NULL THEN
    SELECT category INTO parent_category FROM public.albums WHERE id = NEW.album_id;
    NEW.category := parent_category;
  END IF;

  IF NEW.image_path IS NULL THEN
    RAISE EXCEPTION 'album_images requires a non-empty image_path or image_url.';
  END IF;

  IF NEW.album_id IS NULL AND NEW.category IS NULL THEN
    RAISE EXCEPTION 'album_images requires either an album_id or a category.';
  END IF;

  RETURN NEW;
END;
$$;

-- Keep wedding album 5-10 photo limit triggers scoped strictly to album-linked rows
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

-- Sync child image categories if an album's category changes
CREATE OR REPLACE FUNCTION public.sync_album_category_to_images()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.category IS DISTINCT FROM OLD.category THEN
    UPDATE public.album_images
    SET category = NEW.category
    WHERE album_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_albums_sync_category_to_images ON public.albums;
CREATE TRIGGER trg_albums_sync_category_to_images
  AFTER UPDATE OF category ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_album_category_to_images();

-- ------------------------------------------------------------------------------
-- 3. Update Public Read RLS on `public.album_images` (keeps admin-only writes!)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published album images" ON public.album_images;
CREATE POLICY "Public read published album images"
  ON public.album_images
  FOR SELECT
  TO anon, authenticated
  USING (
    (
      album_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.albums a
        WHERE a.id = album_images.album_id
          AND a.is_published = true
      )
    )
    OR (
      album_id IS NULL
      AND is_published = true
      AND category IS NOT NULL
    )
  );

-- ------------------------------------------------------------------------------
-- 4. Upsert the 11 Photography Categories cleanly in `public.categories`
-- ------------------------------------------------------------------------------
UPDATE public.categories c
SET is_active = false,
    display_order = 99
WHERE c.scope = 'album'
  AND c.slug IN (
    'weddings',
    'pre-weddings',
    'engagements',
    'bridal-portraits',
    'groom-portraits',
    'baby-and-family'
  )
  AND NOT EXISTS (SELECT 1 FROM public.albums a WHERE a.category = c.name)
  AND NOT EXISTS (SELECT 1 FROM public.album_images ai WHERE ai.category = c.name);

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
  ('Food Photography', 'food-photography', 'album', 11, true)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  scope = 'album',
  display_order = EXCLUDED.display_order,
  is_active = true;

-- ------------------------------------------------------------------------------
-- 5. Protect referenced categories (albums OR direct album_images) & sync renames
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_referenced_category_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.scope = 'album' AND (
    EXISTS (SELECT 1 FROM public.albums WHERE category = OLD.name)
    OR EXISTS (SELECT 1 FROM public.album_images WHERE category = OLD.name)
  ) THEN
    RAISE EXCEPTION 'Cannot delete category "%" because existing albums or gallery photographs reference it.', OLD.name;
  END IF;

  IF OLD.scope = 'film' AND EXISTS (
    SELECT 1 FROM public.wedding_films WHERE category = OLD.name
  ) THEN
    RAISE EXCEPTION 'Cannot delete category "%" because existing films reference it.', OLD.name;
  END IF;

  RETURN OLD;
END;
$$;
