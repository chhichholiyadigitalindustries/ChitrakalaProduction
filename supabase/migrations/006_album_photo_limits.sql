-- ==============================================================================
-- Chitrakala Production — Wedding Album Photo Limits (5 to 10 Photos)
-- Migration: 006_album_photo_limits.sql
--
-- Integrity rules enforced at the database layer:
-- 1. An album may contain at most 10 rows in `public.album_images`.
-- 2. An album can only be published (`is_published = true`) when it has
--    between 5 and 10 photographs in `public.album_images`.
-- 3. If deleting photographs from an existing album causes its count to drop
--    below 5, that album is automatically reverted to Draft (`is_published = false`)
--    unless the parent album itself is being deleted (`ON DELETE CASCADE`).
-- ==============================================================================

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
  IF NEW.is_published = true THEN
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
  SELECT COUNT(*)
  INTO remaining_count
  FROM public.album_images
  WHERE album_id = OLD.album_id;

  IF remaining_count < 5 THEN
    UPDATE public.albums
    SET is_published = false
    WHERE id = OLD.album_id
      AND is_published = true;
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_album_images_unpublish_below_5 ON public.album_images;
CREATE TRIGGER trg_album_images_unpublish_below_5
  AFTER DELETE ON public.album_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_published_album_after_image_delete();
