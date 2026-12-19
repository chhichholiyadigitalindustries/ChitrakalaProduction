# Chitrakala Production — Client Handover & Operations Guide

Welcome to your official photography studio website and content management system built for **Chitrakala Production** (Paras Wali Gali, Charkhi Dadri, Haryana 127306).

This document explains how to sign in, upload photographs, update your Director Profile, write and publish blog articles, manage enquiries, and keep your site backed up securely.

---

## 1. Website URL

- **Live Public Website:** https://chitrakalaproduction.com/
- **Key Public Pages:**
  - Home: `https://chitrakalaproduction.com/`
  - The Studio (About): `https://chitrakalaproduction.com/about`
  - Director Profile (`Sanjay`): `https://chitrakalaproduction.com/director`
  - Photography Gallery & Albums: `https://chitrakalaproduction.com/portfolio`
  - Cinematic Films: `https://chitrakalaproduction.com/films`
  - Photography Services (11 Specializations): `https://chitrakalaproduction.com/services`
  - Haryana Coverage Hub: `https://chitrakalaproduction.com/areas-we-serve`
  - Studio Blog / Journal: `https://chitrakalaproduction.com/blog`
  - Contact & Enquiry Form: `https://chitrakalaproduction.com/contact`

---

## 2. Admin Panel URL

- **Direct Admin Login URL:** https://chitrakalaproduction.com/admin/login
- **Hidden Website Shortcut:** Double-click (desktop) or press-and-hold for ~1.2 seconds (mobile) on the small `CP` monogram + copyright line in the website footer.

---

## 3. Admin Login Instructions & Account Ownership

1. Visit `https://chitrakalaproduction.com/admin/login`.
2. Enter your authorized studio **SUPER_ADMIN** email (`chitarkalaproductionphotograph@gmail.com`) and your confidential password.
   - *Security note: Passwords, API secret keys, and database credentials are never stored in website source files or this guide.*
3. Choose **Remember session on this device** if signing in from your personal computer, or leave it unchecked on shared devices.
4. If you forget your password, click **Forgot Password** on `/admin/login` to receive a password reset link at your studio email.
5. Always click **Logout** in the left sidebar when finished on public or shared computers.

### Infrastructure Ownership Summary
- **Client Owned & Operated:**
  - Studio Admin login (`chitarkalaproductionphotograph@gmail.com`, `SUPER_ADMIN` role)
  - All photography portfolios, wedding albums, blog articles, videos, and client enquiries stored in Supabase
  - Verified studio branding, phone/WhatsApp (`+91 9812362098`), and Google Business Profile
- **Developer Maintained (Technical Stack):**
  - GitHub repository & automated GitHub Pages deployment workflow (`.github/workflows/deploy.yml`)
  - React + Vite frontend codebase, SEO Schema/Sitemap generator, and Supabase integration security rules

---

## 4. How to Upload Photography Images

Images (JPG, JPEG, PNG, or WebP, **maximum 20 MB per image**) are automatically optimized cleanly for fast loading and stored in your Supabase Storage `wedding-photos` bucket.

### Option A: Category-Wise Gallery (`Photo Gallery` — 11 Categories)
1. Open **Photo Gallery** (`06`) in the Admin sidebar.
2. Select a target category from the dropdown (e.g., `Wedding Photography`, `Pre-Wedding`, `Ring Ceremony`, `Fashion Shoot`, `Event Photography`, `Portrait Photography`, `Product Photography`, `Maternity Shoot`, `Baby Shoot`, `Birthday Shoot`, `Food Photography`).
3. Drag and drop images (or click **Select Images**) into the upload area.
4. Review the previews, enter **Image Title** and optional **Description / Alt text**, and adjust **Display Order** if needed.
5. Click **Upload Queue** to save them directly to Supabase and display them under the matching category tab on `/portfolio`.
6. Use the order inputs or **Delete** button on any uploaded plate to reorder or remove photos at any time.

### Option B: Multi-Photo Wedding Story Albums (`Wedding Albums` — 5 to 10 Photos)
1. Open **Wedding Albums** (`05`) in the Admin sidebar.
2. Click **Create Wedding Album**, enter Album Title, Category, optional Couple Names / Wedding Date / Location, and short Description.
3. Upload **between 5 and 10 photographs** and select one photograph as the **Album Cover**.
4. Save as **Draft** first or click **Publish** (database security enforces at least 5 photos before publishing an album).

---

## 5. How to Manage Photography Categories

- The 11 primary photography categories are pre-configured across both **Photo Gallery** and the public **Weddings / Portfolio** page.
- In **Photo Gallery (`06`)**, you can filter existing photos by category, verify image counts per category, and use the **Sync Default Categories** banner if categories need alignment after a database update.
- Additional album or film category sorting and visibility controls are accessible via `/admin/dashboard/categories` when needed.
- Categories that already contain published albums cannot be deleted accidentally until those albums are reassigned.

---

## 6. How to Update the Director Profile (`Sanjay`)

1. In the Admin sidebar, open **Director Profile** (`04`).
2. Update the following sections as needed:
   - **Director Portrait & Biography:** Replace Sanjay's portrait photograph via **Upload Image**, adjust alt text, and edit any of the biography paragraphs (`bio1`–`bio5`).
   - **Photography Education & Diploma:** Edit institution, qualification, duration, or diploma image if ever updating credentials.
   - **Recognition & Achievement:** Edit award details or appreciation letter image.
   - **Verified Certificate Gallery:** Adjust section heading and description.
3. Toggle visibility per section, click **Save Draft** to inspect via **Preview Draft**, and click **Publish to Website** when ready.

---

## 7. How to Create and Publish Blogs

1. Open **Blog Management** (`08`) in the Admin sidebar.
2. Click **Write New Article**.
3. Enter:
   - **Blog Title** (the clean URL slug is generated automatically and can be adjusted before publishing)
   - **Category** (9 categories: `Wedding Photography`, `Pre-Wedding Photography`, `Photography Tips`, `Wedding Planning`, `Event Photography`, `Portrait Photography`, `Fashion Photography`, `Behind the Lens`, `Inspiration & Ideas`)
   - **Short Description / Excerpt** and **Author Name** (defaults to `Sanjay`)
   - **Tags** (comma-separated, e.g., `Haryana Weddings, Natural Light`)
4. Write formatted content using the **Rich Text Editor** (`Paragraph`, `H2`, `H3`, **Bold**, *Italic*, Underline, Bullet & Numbered Lists, Alignment, Links, and **Preview** mode).
5. Fill out the **SEO & Social Metadata** fields (`SEO Title`, `Meta Description`, `Focus Keyword`, and Open Graph details).
6. Click **Save Draft** to preview privately (`/blog/<slug>?cms_preview=1`), or click **Publish Article** to make it live on `/blog`. You can also click **Unpublish** or **Delete** with confirmation from the Blog Management table.

---

## 8. How to Upload Multiple Blog Images

1. Inside the Blog Editor (`Admin -> Blog Management`), upload a **Cover Image** (up to 20 MB).
2. In the **Article Images (Unlimited)** uploader section, select and upload **1, 2, 3, 4, or as many images as needed** for the story.
3. For each uploaded image:
   - Add descriptive **Alt Text** (important for Google Image SEO) and an optional **Caption**.
   - Adjust **Display Order** to arrange the supplementary article gallery.
   - Click **+ Insert Between Paragraphs** while writing in the editor to place any uploaded image directly inside your article prose with its caption and lightbox zoom support.

---

## 9. How to Manage Enquiries

1. Open **Enquiries** (`12`) in the Admin sidebar. (The sidebar badge automatically shows how many `new` enquiries await attention.)
2. View customer Name, Phone, optional Email, Event Type, Event Date, Event Location, and Message.
3. Update each enquiry's workflow status between **New**, **Contacted**, and **Closed** as you respond over WhatsApp or phone (`+91 9812362098`).
4. Delete spam or obsolete enquiries with confirmation when needed.

---

## 10. Basic Website Maintenance Instructions

- **Verify Public Pages Monthly:** Check `/portfolio`, `/blog`, and `/contact` after adding major albums or blog updates.
- **Website & SEO Settings (`11`) & Contact Info (`10`):** Keep phone, WhatsApp number, Google Maps link, email (when ready), opening hours (when confirmed), and announcement banner up to date without touching code.
- **XML Sitemap Sync:** Whenever new blog articles or wedding albums are published, triggering a site redeploy (`Actions -> Deploy to GitHub Pages -> Run workflow`) automatically regenerates `sitemap.xml` with your new article URLs for Google Search Console. You can also copy individual `<url>` XML entries directly using the sitemap helper inside **Blog Management**.
- **Required Database Setup Verification (If Any Feature Shows Setup Notice):** Ensure pending additive SQL scripts (`009_photography_categories_and_gallery.sql` and `010_blog_management_system.sql`) have been run once in Supabase SQL Editor.

---

## 11. Backup and Recovery Instructions

1. **Database & Media Backups (Supabase):**
   - Enable automated daily database backups inside the Supabase Dashboard (`Database -> Backups`, or take manual database exports before major edits).
   - Keep local archival copies of high-resolution photographs and video reels on external studio drives before uploading web copies.
   - Never share `.env.local` keys, Supabase `service_role` keys, or admin passwords in plain emails or documents.
2. **Source Code & Hosting Recovery (GitHub):**
   - Every committed release is stored in Git history on branch `main`.
   - To redeploy the public frontend at any time, run the `Deploy to GitHub Pages` workflow in the repository's **Actions** tab or push to `main`.
3. **Password / Access Compromise:**
   - Immediately reset the password inside **Supabase Dashboard -> Authentication -> Users** and rotate `is_active` inside `public.admin_users` if unauthorized access is ever suspected.

---

## 12. Support and Maintenance Contact Details

- **Studio Brand Owner Contact (Chitrakala Production):**
  - Studio Address: Paras Wali Gali, Charkhi Dadri, Haryana 127306
  - Phone & WhatsApp: `+91 9812362098`
  - Studio Email Account: `chitarkalaproductionphotograph@gmail.com`
- **Development & Technical Maintenance Partner:**
  - **CHHICHHOLIYA DIGITAL INDUSTRIES (CDI)**
  - Developer Website: https://chhichholiyadigitalindustries.github.io/chhichholiyadigitalindustries/
