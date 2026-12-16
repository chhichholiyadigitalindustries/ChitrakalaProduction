-- ==============================================================================
-- Chitrakala Production — Supabase Storage Setup (`wedding-photos`)
-- Run this in Supabase Dashboard -> SQL Editor if the `wedding-photos` bucket
-- does not exist yet on your project.
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wedding-photos',
  'wedding-photos',
  true,
  15728640,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read portfolio storage objects" ON storage.objects;
CREATE POLICY "Public read portfolio storage objects"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'wedding-photos');

DROP POLICY IF EXISTS "Admin upload portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin upload portfolio storage objects"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_admin()
    AND bucket_id = 'wedding-photos'
  );

DROP POLICY IF EXISTS "Admin update portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin update portfolio storage objects"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    public.is_active_admin()
    AND bucket_id = 'wedding-photos'
  )
  WITH CHECK (
    public.is_active_admin()
    AND bucket_id = 'wedding-photos'
  );

DROP POLICY IF EXISTS "Admin delete portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin delete portfolio storage objects"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    public.is_active_admin()
    AND bucket_id = 'wedding-photos'
  );

SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'wedding-photos';
