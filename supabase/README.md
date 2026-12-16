# Chitrakala Production — Supabase Backend Setup Guide

This folder contains the complete PostgreSQL schema, Row Level Security (RLS) policies, admin role authorization, 5–10 photo album limits, and Supabase Storage bucket definitions for **Chitrakala Production**.

## 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com) and create a new project.
2. Open **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public** key (`VITE_SUPABASE_ANON_KEY`)
3. Never place the `service_role` key in `.env.local` or any `VITE_*` frontend variable.

## 2. Configure Local Environment Variables

Fill your credentials in `.env.local` in the project root (created from `.env.example`, already git-ignored):

```env
VITE_SITE_URL=http://localhost:5173
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

## 3. Initialize Database & Storage

### Option A — Quick One-Click Setup (Recommended)
Open **Supabase Dashboard → SQL Editor → New Query**, paste the full contents of [`supabase/FULL_SETUP.sql`](FULL_SETUP.sql), and click **Run**.

### Option B — Step-by-Step Migrations (In Order)
1. `supabase/migrations/001_initial_schema.sql` — Core tables (`albums`, `album_images`, `wedding_films`, `services`, `enquiries`, `website_settings`).
2. `supabase/migrations/002_rls_policies.sql` — Public visitor read-published-only & enquiry submission RLS rules.
3. `supabase/migrations/003_storage_buckets.sql` — 5 storage buckets (`wedding-photos`, `wedding-covers`, `wedding-videos`, `film-thumbnails`, `website-assets`).
4. `supabase/migrations/004_admin_auth_and_rls.sql` — `admin_users` table, `is_active_admin()`, `is_super_admin()`, and admin write policies on tables + storage.
5. `supabase/migrations/005_dashboard_extensions.sql` — `categories` table, category protection triggers, and enquiry statuses.
6. `supabase/migrations/006_album_photo_limits.sql` — Enforces 5–10 photos per published album and max 10 photos per album.
7. *(Optional)* `supabase/seed_services.sql` — Populates the 9 studio offerings (already included idempotently in `FULL_SETUP.sql`).

## 4. Provision First Admin User

Follow [`supabase/ADMIN_PROVISIONING.md`](ADMIN_PROVISIONING.md) to create your user in **Authentication → Users** and grant `SUPER_ADMIN` in `public.admin_users`.

## 5. Verify Backend Connectivity

After setting `.env.local` and running `FULL_SETUP.sql`:

```bash
npm run backend:check
```

This checks live database reachability, required tables, public RLS read rules, and storage bucket setup.
