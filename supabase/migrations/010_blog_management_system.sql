-- ==============================================================================
-- Chitrakala Production — Blog Management System Schema & Security
-- Migration: 010_blog_management_system.sql
--
-- Safe, additive, non-destructive migration:
-- 1. Creates `public.blog_categories` and seeds the 9 photography blog categories.
-- 2. Creates `public.blog_posts` with Draft/Published workflow, author, SEO
--    metadata, rich content HTML, and structured block metadata.
-- 3. Creates `public.blog_images` supporting unlimited images per blog post
--    with alt text, captions, and display ordering.
-- 4. Enables strict Row Level Security reusing `public.is_active_admin()`.
--    Public visitors can read published posts, active categories, and images of
--    published posts only. Drafts remain strictly admin-only.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. blog_categories
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_blog_categories_active_order
  ON public.blog_categories (is_active, display_order, name);

DROP TRIGGER IF EXISTS trg_blog_categories_updated_at ON public.blog_categories;
CREATE TRIGGER trg_blog_categories_updated_at
  BEFORE UPDATE ON public.blog_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.blog_categories (name, slug, display_order, is_active)
VALUES
  ('Wedding Photography', 'wedding-photography', 1, true),
  ('Pre-Wedding Photography', 'pre-wedding-photography', 2, true),
  ('Photography Tips', 'photography-tips', 3, true),
  ('Wedding Planning', 'wedding-planning', 4, true),
  ('Event Photography', 'event-photography', 5, true),
  ('Portrait Photography', 'portrait-photography', 6, true),
  ('Fashion Photography', 'fashion-photography', 7, true),
  ('Behind the Lens', 'behind-the-lens', 8, true),
  ('Inspiration & Ideas', 'inspiration-and-ideas', 9, true)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  display_order = EXCLUDED.display_order,
  is_active = true;

-- ------------------------------------------------------------------------------
-- 2. blog_posts
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  excerpt TEXT,
  content_html TEXT NOT NULL DEFAULT '',
  category_id UUID REFERENCES public.blog_categories(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'Wedding Photography',
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
  author_name TEXT NOT NULL DEFAULT 'Sanjay',
  cover_image_url TEXT,
  cover_storage_path TEXT,
  cover_image_alt TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  seo_title TEXT,
  meta_description TEXT,
  focus_keyword TEXT,
  og_title TEXT,
  og_description TEXT,
  og_image_url TEXT,
  canonical_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_published_date
  ON public.blog_posts (is_published, published_at DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_blog_posts_category_published
  ON public.blog_posts (category, is_published, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_blog_posts_slug
  ON public.blog_posts (slug);

CREATE OR REPLACE FUNCTION public.sync_blog_post_fields()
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

  IF NEW.is_published = true AND NEW.published_at IS NULL THEN
    NEW.published_at := timezone('utc', now());
  END IF;

  NEW.category := COALESCE(NULLIF(trim(NEW.category), ''), 'Wedding Photography');
  NEW.author_name := COALESCE(NULLIF(trim(NEW.author_name), ''), 'Sanjay');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_blog_posts_sync_fields ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_sync_fields
  BEFORE INSERT OR UPDATE ON public.blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_blog_post_fields();

DROP TRIGGER IF EXISTS trg_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. blog_images (Unlimited images per blog post)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL CHECK (char_length(trim(image_url)) > 0),
  storage_path TEXT,
  alt_text TEXT,
  caption TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_blog_images_blog_order
  ON public.blog_images (blog_id, display_order, created_at);

-- ------------------------------------------------------------------------------
-- 4. Row Level Security Policies (Public read published only; Admin-only writes)
-- ------------------------------------------------------------------------------
ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active blog categories" ON public.blog_categories;
CREATE POLICY "Public read active blog categories"
  ON public.blog_categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admin manage blog categories" ON public.blog_categories;
CREATE POLICY "Admin manage blog categories"
  ON public.blog_categories
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Public read published blog posts" ON public.blog_posts;
CREATE POLICY "Public read published blog posts"
  ON public.blog_posts
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true AND status = 'published');

DROP POLICY IF EXISTS "Admin manage blog posts" ON public.blog_posts;
CREATE POLICY "Admin manage blog posts"
  ON public.blog_posts
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Public read published blog images" ON public.blog_images;
CREATE POLICY "Public read published blog images"
  ON public.blog_images
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.blog_posts bp
      WHERE bp.id = blog_images.blog_id
        AND bp.is_published = true
        AND bp.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Admin manage blog images" ON public.blog_images;
CREATE POLICY "Admin manage blog images"
  ON public.blog_images
  FOR ALL
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());
