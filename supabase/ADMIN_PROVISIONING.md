# Chitrakala Production — Initial SUPER_ADMIN Provisioning Guide

This studio application does **not** expose any public signup form or auto-promote new users. Only users explicitly listed in `public.admin_users` with `is_active = true` can sign in to `/admin` and pass PostgreSQL Row Level Security checks.

## Prerequisites

1. Confirm the 6 core tables (`admin_users`, `albums`, `album_images`, `wedding_films`, `enquiries`, `website_settings`) and RLS policies from `DATABASE_SECURITY_SETUP.sql` are applied.
2. Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured in `.env.local` (or your hosting environment).
3. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to your site origin (e.g., `http://localhost:5173` during development or your live domain).
   - Add Redirect URLs:
     - `http://localhost:5173/admin/reset-password`
     - `https://YOUR_PRODUCTION_DOMAIN/admin/reset-password`

## Step 1: Create or Invite the Studio Owner Account (Supabase Dashboard)

### Recommended Option A — Invite User (Zero Shared Passwords)
1. Open **Supabase Dashboard → Authentication → Users**.
2. Click **Invite user** and enter the studio owner's email address.
3. Supabase emails a secure one-time setup link directly to the owner so they choose their own password privately.

### Option B — Create User Directly
1. Click **Add user → Create new user**.
2. Enter the owner's email and a strong temporary password, check **Auto Confirm User**, and ask the owner to immediately use **Forgot password** on `/admin/login` to set their personal password.

## Step 2: Grant `SUPER_ADMIN` Role in `public.admin_users`

Copy the new user's **User UID** from **Authentication → Users** and execute in **SQL Editor**:

```sql
INSERT INTO public.admin_users (user_id, email, role, is_active)
VALUES (
  'PASTE-AUTH-USER-UUID-HERE',
  'owner-email@example.com',
  'SUPER_ADMIN',
  true
);
```

## Step 3: Verify Access

1. Visit `/admin/login`.
2. Sign in with the provisioned email and password.
3. Confirm access to `/admin` displays your verified `SUPER_ADMIN` role.

## Managing Additional Admins or Revoking Access

- **Add an editor (`ADMIN`):** Create/invite the user in Authentication, then insert into `public.admin_users` with `role = 'ADMIN'`.
- **Immediately revoke access:** Set `is_active = false` in `public.admin_users`:

```sql
UPDATE public.admin_users
SET is_active = false
WHERE email = 'user@example.com';
```

Because RLS policies evaluate `public.is_active_admin()` on every query, deactivation takes effect immediately across both UI and database APIs.

## Temporary Demo `SUPER_ADMIN` Testing & Handover Cleanup

If you want to test the full Admin Dashboard and Album Upload workflow before creating the studio owner's account, keep the demo account completely separate from the owner's future email:

1. Create a temporary demo user in **Supabase Dashboard → Authentication → Users → Add user → Create new user** (check **Auto Confirm User**) and copy its **User UID**.
2. Register that demo UID in `public.admin_users` as an active `SUPER_ADMIN`:

```sql
INSERT INTO public.admin_users (user_id, email, role, is_active)
VALUES (
  'PASTE-DEMO-AUTH-USER-UUID-HERE',
  'PASTE-DEMO-EMAIL-HERE',
  'SUPER_ADMIN',
  true
);
```

3. Sign in at `/admin/login`, verify `SUPER_ADMIN` role in **Settings**, and test creating, uploading 5–10 photos, publishing, unpublishing, and deleting temporary test albums.
4. **Before handing over to the studio owner:**
   - Provision the studio owner's own separate user (`auth.users` + `public.admin_users`).
   - Delete any temporary test albums/photos in the dashboard.
   - Remove the temporary demo account from both `public.admin_users` and **Authentication → Users**:

```sql
DELETE FROM public.admin_users
WHERE email = 'PASTE-DEMO-EMAIL-HERE';
```
