-- ==============================================================================
-- Chitrakala Production — Supabase Storage Buckets & Policies
-- Migration: 003_storage_buckets.sql
--
-- Buckets:
--   1. wedding-photos   (public portfolio photographs, <= 15 MB, JPG/JPEG/PNG/WebP)
--   2. wedding-covers   (public album cover images, <= 10 MB, JPG/JPEG/PNG/WebP)
--   3. wedding-videos   (public published films, <= 250 MB, MP4/MOV)
--   4. film-thumbnails  (public film poster frames, <= 10 MB, JPG/JPEG/PNG/WebP)
--   5. website-assets   (public studio assets, <= 10 MB, JPG/JPEG/PNG/WebP)
--
-- Security:
-- - Public read is restricted exclusively to these 5 public portfolio buckets.
-- - Public visitors have NO upload, overwrite, or delete permissions.
-- - Authenticated Admin upload/delete policies will be added in the next phase.
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'wedding-photos',
    'wedding-photos',
    true,
    15728640,
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  ),
  (
    'wedding-covers',
    'wedding-covers',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  ),
  (
    'wedding-videos',
    'wedding-videos',
    true,
    262144000,
    ARRAY['video/mp4', 'video/quicktime']
  ),
  (
    'film-thumbnails',
    'film-thumbnails',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  ),
  (
    'website-assets',
    'website-assets',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access ONLY for published portfolio buckets
DROP POLICY IF EXISTS "Public read portfolio storage objects" ON storage.objects;
CREATE POLICY "Public read portfolio storage objects"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id IN (
      'wedding-photos',
      'wedding-covers',
      'wedding-videos',
      'film-thumbnails',
      'website-assets'
    )
  );
