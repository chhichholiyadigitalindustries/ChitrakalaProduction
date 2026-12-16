-- ==============================================================================
-- Chitrakala Production — Initial PostgreSQL Schema
-- Migration: 001_initial_schema.sql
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
-- A. albums
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  couple_names TEXT,
  description TEXT,
  event_date DATE,
  event_location TEXT,
  category TEXT NOT NULL CHECK (
    category IN (
      'Weddings',
      'Pre-Weddings',
      'Engagements',
      'Bridal Portraits',
      'Groom Portraits',
      'Baby & Family'
    )
  ),
  cover_image TEXT,
  cover_storage_path TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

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

-- ------------------------------------------------------------------------------
-- B. album_images
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.album_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL CHECK (char_length(trim(image_url)) > 0),
  storage_path TEXT,
  image_title TEXT,
  image_description TEXT,
  aspect_ratio TEXT NOT NULL DEFAULT '4/5' CHECK (aspect_ratio IN ('4/5', '3/2', '16/9')),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_album_images_album_order
  ON public.album_images (album_id, display_order, created_at);

-- ------------------------------------------------------------------------------
-- C. wedding_films
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wedding_films (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT,
  couple_names TEXT,
  category TEXT NOT NULL CHECK (
    category IN (
      'Wedding Highlights',
      'Wedding Teasers',
      'Pre-Wedding Films',
      'Cinematic Stories'
    )
  ),
  thumbnail_url TEXT,
  thumbnail_storage_path TEXT,
  video_url TEXT NOT NULL CHECK (char_length(trim(video_url)) > 0),
  video_storage_path TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_wedding_films_published_order
  ON public.wedding_films (is_published, display_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wedding_films_category_published
  ON public.wedding_films (category, is_published, display_order);

DROP TRIGGER IF EXISTS trg_wedding_films_updated_at ON public.wedding_films;
CREATE TRIGGER trg_wedding_films_updated_at
  BEFORE UPDATE ON public.wedding_films
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- D. services
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- E. enquiries
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  phone TEXT NOT NULL CHECK (char_length(regexp_replace(phone, '\D', '', 'g')) >= 10),
  email TEXT NOT NULL CHECK (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  event_type TEXT NOT NULL CHECK (char_length(trim(event_type)) >= 2),
  event_date DATE,
  event_location TEXT,
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'booked', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status_created
  ON public.enquiries (status, created_at DESC);

-- ------------------------------------------------------------------------------
-- F. website_settings
-- ------------------------------------------------------------------------------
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
