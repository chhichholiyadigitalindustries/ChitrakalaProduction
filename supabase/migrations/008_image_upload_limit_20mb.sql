-- ==============================================================================
-- Chitrakala Production — Update Image Upload Limit to 20 MB (20,971,520 bytes)
-- Migration: 008_image_upload_limit_20mb.sql
--
-- Safe, non-destructive migration:
-- - Updates `file_size_limit` on existing `wedding-photos` (and CMS image
--   buckets) to 20971520 bytes (20 MB).
-- - Does NOT drop, delete, or recreate any storage bucket.
-- - Preserves existing `allowed_mime_types` (JPEG, JPG, PNG, WebP).
-- - Preserves `wedding-videos` limits, database tables, admin auth, and RLS.
-- ==============================================================================

UPDATE storage.buckets
SET file_size_limit = 20971520
WHERE id IN (
  'wedding-photos',
  'wedding-covers',
  'film-thumbnails',
  'website-assets'
);

SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN (
  'wedding-photos',
  'wedding-covers',
  'film-thumbnails',
  'website-assets',
  'wedding-videos'
)
ORDER BY id;
