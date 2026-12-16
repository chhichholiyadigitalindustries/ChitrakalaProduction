-- ==============================================================================
-- Chitrakala Production — Admin Authorization & Protected RLS Policies
-- Migration: 004_admin_auth_and_rls.sql
--
-- Security Model:
-- - Creates `public.admin_users` linked to `auth.users(id)`.
-- - Roles restricted strictly to `SUPER_ADMIN` and `ADMIN`.
-- - No public signup or auto-promotion triggers exist.
-- - Server-side `SECURITY DEFINER` helpers verify both `auth.uid()` AND
--   `is_active = true` before permitting any administrative reads or writes.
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

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- Server-side authorization helper functions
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
-- RLS Policies: admin_users
-- - Authenticated active admins can read only their own row.
-- - SUPER_ADMIN can view and manage all admin_users rows.
-- - Zero anonymous (`anon`) access.
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin read own active profile" ON public.admin_users;
CREATE POLICY "Admin read own active profile"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND is_active = true);

DROP POLICY IF EXISTS "Super admin manage admin users" ON public.admin_users;
CREATE POLICY "Super admin manage admin users"
  ON public.admin_users
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- ------------------------------------------------------------------------------
-- RLS Policies: Administrative full access on CMS & Enquiry tables
-- (Public visitor policies from 002_rls_policies.sql remain intact.)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin manage albums" ON public.albums;
CREATE POLICY "Admin manage albums"
  ON public.albums
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage album images" ON public.album_images;
CREATE POLICY "Admin manage album images"
  ON public.album_images
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage wedding films" ON public.wedding_films;
CREATE POLICY "Admin manage wedding films"
  ON public.wedding_films
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage services" ON public.services;
CREATE POLICY "Admin manage services"
  ON public.services
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin manage website settings" ON public.website_settings;
CREATE POLICY "Admin manage website settings"
  ON public.website_settings
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin read enquiries" ON public.enquiries;
CREATE POLICY "Admin read enquiries"
  ON public.enquiries
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admin update enquiries" ON public.enquiries;
CREATE POLICY "Admin update enquiries"
  ON public.enquiries
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin delete enquiries" ON public.enquiries;
CREATE POLICY "Admin delete enquiries"
  ON public.enquiries
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- RLS Policies: Storage object write access for active admins only
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin upload portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin upload portfolio storage objects"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_admin()
    AND bucket_id IN (
      'wedding-photos',
      'wedding-covers',
      'wedding-videos',
      'film-thumbnails',
      'website-assets'
    )
  );

DROP POLICY IF EXISTS "Admin update portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin update portfolio storage objects"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    public.is_active_admin()
    AND bucket_id IN (
      'wedding-photos',
      'wedding-covers',
      'wedding-videos',
      'film-thumbnails',
      'website-assets'
    )
  )
  WITH CHECK (
    public.is_active_admin()
    AND bucket_id IN (
      'wedding-photos',
      'wedding-covers',
      'wedding-videos',
      'film-thumbnails',
      'website-assets'
    )
  );

DROP POLICY IF EXISTS "Admin delete portfolio storage objects" ON storage.objects;
CREATE POLICY "Admin delete portfolio storage objects"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    public.is_active_admin()
    AND bucket_id IN (
      'wedding-photos',
      'wedding-covers',
      'wedding-videos',
      'film-thumbnails',
      'website-assets'
    )
  );
