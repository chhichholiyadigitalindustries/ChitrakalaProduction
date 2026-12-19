/**
 * Build-time XML sitemap generator for Chitrakala Production.
 *
 * Combines:
 * 1. Core public pages, 11 photography service pages, and Haryana location guides
 * 2. Fallback curated monograph routes (/portfolio/:slug)
 * 3. Live published albums and published blog posts from Supabase (when env vars
 *    and tables are present)
 *
 * Never uses service-role keys and never fails a build if Supabase is unreachable
 * or migration 010 has not been applied yet.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const RAW_SITE_URL = (process.env.VITE_SITE_URL || '').trim();
const SITE_URL = (
  RAW_SITE_URL && !/(localhost|127\.0\.0\.1)/i.test(RAW_SITE_URL)
    ? RAW_SITE_URL
    : 'https://chitrakalaproduction.com'
).replace(/\/+$/, '');

const STATIC_ENTRIES = [
  { loc: '/', priority: '1.0', changefreq: 'weekly' },
  { loc: '/about', priority: '0.8', changefreq: 'monthly' },
  { loc: '/director', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services', priority: '0.9', changefreq: 'weekly' },
  { loc: '/services/wedding-photography', priority: '0.9', changefreq: 'weekly' },
  { loc: '/services/pre-wedding-photography', priority: '0.9', changefreq: 'weekly' },
  { loc: '/services/ring-ceremony-photography', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/fashion-shoot', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/event-photography', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/portrait-photography', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/product-photography', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/maternity-shoot', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/baby-shoot', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/birthday-shoot', priority: '0.8', changefreq: 'monthly' },
  { loc: '/services/food-photography', priority: '0.8', changefreq: 'monthly' },
  { loc: '/areas-we-serve', priority: '0.9', changefreq: 'weekly' },
  { loc: '/photography-in-charkhi-dadri', priority: '0.9', changefreq: 'monthly' },
  { loc: '/photography-in-bhiwani', priority: '0.8', changefreq: 'monthly' },
  { loc: '/photography-in-rohtak', priority: '0.8', changefreq: 'monthly' },
  { loc: '/photography-in-jhajjar', priority: '0.8', changefreq: 'monthly' },
  { loc: '/portfolio', priority: '0.9', changefreq: 'weekly' },
  { loc: '/portfolio/sacred-fire-and-vows', priority: '0.7', changefreq: 'monthly' },
  { loc: '/portfolio/bridal-quarters-monograph', priority: '0.7', changefreq: 'monthly' },
  { loc: '/portfolio/polki-silk-and-shadow', priority: '0.7', changefreq: 'monthly' },
  { loc: '/portfolio/sandstone-and-studio-noir', priority: '0.7', changefreq: 'monthly' },
  { loc: '/portfolio/courtyard-ceremony-portraits', priority: '0.7', changefreq: 'monthly' },
  { loc: '/portfolio/ivory-sherwani-morning-calm', priority: '0.7', changefreq: 'monthly' },
  { loc: '/portfolio/childhood-and-family-light', priority: '0.7', changefreq: 'monthly' },
  { loc: '/films', priority: '0.9', changefreq: 'weekly' },
  { loc: '/blog', priority: '0.9', changefreq: 'weekly' },
  { loc: '/contact', priority: '0.8', changefreq: 'monthly' },
];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function readLocalEnv() {
  const env = {
    url: process.env.VITE_SUPABASE_URL || '',
    anonKey: process.env.VITE_SUPABASE_ANON_KEY || '',
  };

  if (env.url && env.anonKey) return env;

  try {
    const raw = await fs.readFile(path.join(ROOT_DIR, '.env.local'), 'utf8');
    raw.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) return;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (key === 'VITE_SUPABASE_URL' && !env.url) env.url = val;
      if (key === 'VITE_SUPABASE_ANON_KEY' && !env.anonKey) env.anonKey = val;
    });
  } catch {
    // No .env.local present (standard in CI when env vars are set)
  }

  return env;
}

async function fetchPublishedDynamicEntries({ url, anonKey }) {
  if (!url || !anonKey) return [];
  const baseRest = `${url.replace(/\/+$/, '')}/rest/v1`;
  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
  };

  const results = [];

  try {
    const albumsRes = await fetch(
      `${baseRest}/albums?select=slug,updated_at&status=eq.published`,
      { headers, signal: AbortSignal.timeout(4000) }
    );
    if (albumsRes.ok) {
      const rows = await albumsRes.json();
      if (Array.isArray(rows)) {
        rows.forEach((row) => {
          if (row?.slug) {
            results.push({
              loc: `/portfolio/${row.slug}`,
              priority: '0.7',
              changefreq: 'monthly',
              lastmod: row.updated_at ? row.updated_at.slice(0, 10) : undefined,
            });
          }
        });
      }
    }
  } catch {
    // Ignore transient fetch issues during static sitemap generation
  }

  try {
    const blogsRes = await fetch(
      `${baseRest}/blog_posts?select=slug,updated_at,published_at&is_published=eq.true&status=eq.published`,
      { headers, signal: AbortSignal.timeout(4000) }
    );
    if (blogsRes.ok) {
      const rows = await blogsRes.json();
      if (Array.isArray(rows)) {
        rows.forEach((row) => {
          if (row?.slug) {
            const stamp = row.updated_at || row.published_at;
            results.push({
              loc: `/blog/${row.slug}`,
              priority: '0.8',
              changefreq: 'weekly',
              lastmod: stamp ? stamp.slice(0, 10) : undefined,
            });
          }
        });
      }
    }
  } catch {
    // Migration 010 may not be applied yet; continue cleanly
  }

  return results;
}

async function run() {
  const env = await readLocalEnv();
  const dynamicEntries = await fetchPublishedDynamicEntries(env);

  const merged = new Map();
  [...STATIC_ENTRIES, ...dynamicEntries].forEach((entry) => {
    const normalizedPath = entry.loc === '/' ? '/' : entry.loc.replace(/\/+$/, '');
    const fullUrl = `${SITE_URL}${normalizedPath}`;
    merged.set(fullUrl, { ...entry, fullUrl });
  });

  const urlBlocks = Array.from(merged.values())
    .map((item) => {
      const lines = [
        '  <url>',
        `    <loc>${escapeXml(item.fullUrl)}</loc>`,
      ];
      if (item.lastmod) {
        lines.push(`    <lastmod>${escapeXml(item.lastmod)}</lastmod>`);
      }
      if (item.changefreq) {
        lines.push(`    <changefreq>${escapeXml(item.changefreq)}</changefreq>`);
      }
      if (item.priority) {
        lines.push(`    <priority>${escapeXml(item.priority)}</priority>`);
      }
      lines.push('  </url>');
      return lines.join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlBlocks}\n</urlset>\n`;

  const targetPath = path.join(ROOT_DIR, 'public', 'sitemap.xml');
  await fs.writeFile(targetPath, xml, 'utf8');
  console.log(`Generated sitemap.xml with ${merged.size} URLs.`);
}

run();
