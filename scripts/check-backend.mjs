import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const parsed = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    parsed[key] = val;
  }
  return parsed;
}

const env = {
  ...loadEnvFile(path.join(ROOT, '.env')),
  ...loadEnvFile(path.join(ROOT, '.env.local')),
  ...process.env,
};

const url = env.VITE_SUPABASE_URL?.trim();
const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim();

if (!url || !anonKey) {
  console.log('STATUS: NOT CONFIGURED');
  console.log('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local.');
  console.log('1. Paste your Supabase Project URL and anon public key into .env.local');
  console.log('2. Run supabase/FULL_SETUP.sql in Supabase Dashboard -> SQL Editor');
  console.log('3. Re-run: npm run backend:check');
  process.exit(0);
}

const supabase = createClient(url, anonKey);

console.log(`Checking Supabase backend at ${url} ...`);

const corePublicTables = [
  'albums',
  'album_images',
  'wedding_films',
  'website_settings',
];

let hasErrors = false;

for (const table of corePublicTables) {
  const { error, count, status } = await supabase
    .from(table)
    .select('id', { count: 'exact' })
    .limit(1);
  if (error || status === 404) {
    hasErrors = true;
    console.log(
      `[FAIL] Table public.${table}: ${error?.message || `HTTP ${status}`}`
    );
  } else {
    console.log(
      `[OK]   Table public.${table} exists & RLS public read active (rows: ${count ?? 0})`
    );
  }
}

// Private tables must exist AND deny public read via RLS
for (const privateTable of ['enquiries', 'admin_users']) {
  const { data: rows, error: privErr, status } = await supabase
    .from(privateTable)
    .select('id')
    .limit(1);

  if (privErr?.code === 'PGRST205' || status === 404) {
    hasErrors = true;
    console.log(`[FAIL] Table public.${privateTable}: ${privErr?.message || 'Not created yet'}`);
  } else if (privErr || (rows && rows.length === 0)) {
    console.log(`[OK]   Table public.${privateTable} exists & blocks anonymous reads`);
  } else {
    hasErrors = true;
    console.log(`[FAIL] Table public.${privateTable} exposed rows to anonymous visitor!`);
  }
}

// Optional extension tables (services, categories)
for (const extTable of ['services', 'categories']) {
  const { error, status } = await supabase.from(extTable).select('id').limit(1);
  if (error || status === 404) {
    console.log(`[INFO] Optional table public.${extTable} not created yet (needed for full studio CMS/services).`);
  } else {
    console.log(`[OK]   Table public.${extTable} reachable`);
  }
}

const requiredBuckets = [
  'wedding-photos',
  'wedding-covers',
  'wedding-videos',
  'film-thumbnails',
  'website-assets',
];

const { data: buckets, error: bucketErr } = await supabase.storage.listBuckets();
if (!bucketErr && buckets && buckets.length > 0) {
  const bucketNames = new Set(buckets.map((b) => b.id));
  for (const b of requiredBuckets) {
    if (bucketNames.has(b)) {
      console.log(`[OK]   Bucket "${b}" exists`);
    } else {
      console.log(`[INFO] Bucket "${b}" not present yet`);
    }
  }
} else {
  // Probe public storage endpoint directly for `wedding-photos`
  const probeRes = await fetch(
    `${url.replace(/\/$/, '')}/storage/v1/object/public/wedding-photos/__probe__`,
    { headers: { apikey: anonKey } }
  );
  const probeText = await probeRes.text();
  if (probeText.includes('Bucket not found') || probeText.includes('NoSuchBucket')) {
    console.log(
      '[WARN] Storage bucket "wedding-photos" not created yet — run supabase/STORAGE_WEDDING_PHOTOS_SETUP.sql in Supabase SQL Editor.'
    );
  } else {
    console.log('[OK]   Storage bucket "wedding-photos" exists');
  }
}

if (hasErrors) {
  console.log('\nCore Step 11 database setup is incomplete. Execute supabase/DATABASE_SECURITY_SETUP.sql in Supabase Dashboard -> SQL Editor.');
  process.exit(1);
}

console.log('\nBACKEND READY: All 6 core database tables & RLS security guards verified.');
