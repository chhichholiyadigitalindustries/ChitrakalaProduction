import { publicAsset } from '../config/seo.js';
import {
  getSupabaseClient,
  getSupabasePublicConfig,
  isSupabaseConfigured,
} from '../lib/supabaseConfig.js';

export const STORAGE_BUCKETS = {
  WEDDING_PHOTOS: 'wedding-photos',
  WEDDING_COVERS: 'wedding-covers',
  WEDDING_VIDEOS: 'wedding-videos',
  FILM_THUMBNAILS: 'film-thumbnails',
  WEBSITE_ASSETS: 'website-assets',
};

const IMAGE_MIMES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const VIDEO_MIMES = ['video/mp4', 'video/quicktime'];
const VIDEO_EXTS = ['mp4', 'mov'];

export const BUCKET_RULES = {
  [STORAGE_BUCKETS.WEDDING_PHOTOS]: {
    maxBytes: 20 * 1024 * 1024,
    maxLabel: '20 MB',
    mimes: IMAGE_MIMES,
    extensions: IMAGE_EXTS,
  },
  [STORAGE_BUCKETS.WEDDING_COVERS]: {
    maxBytes: 20 * 1024 * 1024,
    maxLabel: '20 MB',
    mimes: IMAGE_MIMES,
    extensions: IMAGE_EXTS,
  },
  [STORAGE_BUCKETS.FILM_THUMBNAILS]: {
    maxBytes: 20 * 1024 * 1024,
    maxLabel: '20 MB',
    mimes: IMAGE_MIMES,
    extensions: IMAGE_EXTS,
  },
  [STORAGE_BUCKETS.WEBSITE_ASSETS]: {
    maxBytes: 20 * 1024 * 1024,
    maxLabel: '20 MB',
    mimes: IMAGE_MIMES,
    extensions: IMAGE_EXTS,
  },
  [STORAGE_BUCKETS.WEDDING_VIDEOS]: {
    maxBytes: 250 * 1024 * 1024,
    maxLabel: '250 MB',
    mimes: VIDEO_MIMES,
    extensions: VIDEO_EXTS,
  },
};

export function sanitizeSegment(value, fallback = 'item') {
  const cleaned = (value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function sanitizeFileName(originalName) {
  const parts = (originalName || 'file').split('.');
  const ext = parts.length > 1 ? parts.pop().toLowerCase() : '';
  const stem = parts
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  return {
    stem: stem || 'media',
    ext: ext.replace(/[^a-z0-9]/g, ''),
  };
}

/**
 * Generates collision-resistant storage paths organized by album/project folder.
 * Example: albums/sacred-fire-and-vows/1797332000-a4f8b2c1-ceremony.webp
 */
export function buildUniqueStoragePath({ folder = 'general', fileName }) {
  const safeFolder = sanitizeSegment(folder, 'general');
  const { stem, ext } = sanitizeFileName(fileName);
  const uniqueSuffix =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const stamp = Date.now();
  const suffix = ext ? `.${ext}` : '';
  return `${safeFolder}/${stamp}-${uniqueSuffix}-${stem}${suffix}`;
}

export function validateMediaFile(file, bucket) {
  const rules = BUCKET_RULES[bucket];
  if (!rules) {
    return { valid: false, error: `Unknown storage bucket: ${bucket}` };
  }
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const { ext } = sanitizeFileName(file.name);
  const mimeAllowed = rules.mimes.includes((file.type || '').toLowerCase());
  const extAllowed = rules.extensions.includes(ext);

  if (!mimeAllowed && !extAllowed) {
    return {
      valid: false,
      error: `Unsupported file format ("${file.name}"). Allowed: ${rules.extensions
        .join(', ')
        .toUpperCase()}.`,
    };
  }

  if (file.size === 0) {
    return { valid: false, error: `File "${file.name}" appears empty.` };
  }

  if (file.size > rules.maxBytes) {
    const fileMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `"${file.name}" (${fileMb} MB) exceeds the maximum allowed size of ${rules.maxLabel}.`,
    };
  }

  return { valid: true, error: null };
}

export function getPublicStorageUrl(bucket, storagePath) {
  const publicCfg = getSupabasePublicConfig();
  if (!publicCfg || !bucket || !storagePath) return null;
  const encodedPath = storagePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `${publicCfg.url}/storage/v1/object/public/${encodeURIComponent(
    bucket
  )}/${encodedPath}`;
}

/**
 * Resolves a stored value (full URL, local path, or Supabase Storage path)
 * into a displayable image URL.
 */
export function resolveStorageImageUrl(
  rawValue,
  bucket = STORAGE_BUCKETS.WEDDING_PHOTOS
) {
  if (!rawValue || typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return publicAsset(trimmed);
  }
  return getPublicStorageUrl(bucket, trimmed) || trimmed;
}

/**
 * Probes whether a public portfolio Storage bucket exists on the connected project.
 */
export async function verifyStorageBucketExists(
  bucket = STORAGE_BUCKETS.WEDDING_PHOTOS
) {
  const publicCfg = getSupabasePublicConfig();
  if (!publicCfg) {
    return {
      exists: false,
      reason: 'Supabase credentials are not configured in .env.local.',
    };
  }

  try {
    const res = await fetch(
      `${publicCfg.url}/storage/v1/object/public/${encodeURIComponent(
        bucket
      )}/__bucket_probe__`,
      { headers: { apikey: publicCfg.anonKey } }
    );
    const text = await res.text();
    if (text.includes('Bucket not found') || text.includes('NoSuchBucket')) {
      return {
        exists: false,
        reason: `Storage bucket "${bucket}" has not been created in Supabase yet. Run supabase/STORAGE_WEDDING_PHOTOS_SETUP.sql in Supabase SQL Editor.`,
      };
    }
    return { exists: true, reason: null };
  } catch (err) {
    return {
      exists: false,
      reason: err?.message || `Unable to reach storage bucket "${bucket}".`,
    };
  }
}

function uploadViaXhrWithProgress({
  url,
  anonKey,
  accessToken,
  bucket,
  storagePath,
  file,
  onProgress,
}) {
  return new Promise((resolve) => {
    const encodedPath = storagePath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const endpoint = `${url}/storage/v1/object/${encodeURIComponent(
      bucket
    )}/${encodedPath}`;

    const formData = new FormData();
    formData.append('cacheControl', '3600');
    formData.append('', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('apikey', anonKey);
    xhr.setRequestHeader('x-upsert', 'false');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0 && typeof onProgress === 'function') {
        const pct = Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100)));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (typeof onProgress === 'function') onProgress(100);
        resolve({ ok: true, status: xhr.status, error: null });
        return;
      }

      let message = `Upload failed (HTTP ${xhr.status}).`;
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (parsed.message || parsed.error) {
          message = parsed.message || parsed.error;
        }
      } catch {
        // Keep HTTP error fallback
      }
      resolve({ ok: false, status: xhr.status, error: message });
    };

    xhr.onerror = () => {
      resolve({
        ok: false,
        status: 0,
        error: 'Network error during upload. Check your connection and try again.',
      });
    };

    xhr.onabort = () => {
      resolve({ ok: false, status: 0, error: 'Upload was cancelled.' });
    };

    xhr.send(formData);
  });
}

/**
 * Compresses oversized uploaded camera photographs client-side into crisp WebP
 * (max 1800px edge, quality 0.86) to preserve skin tones and sharp details while
 * preventing multi-megabyte originals from slowing down Supabase Storage delivery.
 * Skips files that are already lightweight WebP/AVIF assets.
 */
async function optimizeImageForUpload(file, bucket) {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !file ||
    !file.type?.startsWith('image/')
  ) {
    return file;
  }

  const isAlreadyOptimal =
    (file.type === 'image/webp' || file.type === 'image/avif') &&
    file.size <= 380 * 1024;
  if (isAlreadyOptimal) return file;

  const maxEdge =
    bucket === STORAGE_BUCKETS.WEBSITE_ASSETS ? 1920 : 1800;

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = objectUrl;
      });

      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      if (!srcW || !srcH) return file;

      const longest = Math.max(srcW, srcH);
      const scale = longest > maxEdge ? maxEdge / longest : 1;
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.86)
      );

      if (!blob || blob.size === 0 || blob.size >= file.size) {
        return file;
      }

      const stem = (file.name || 'photo').replace(/\.[^.]+$/, '');
      return new File([blob], `${stem}.webp`, {
        type: 'image/webp',
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

const EXPECTED_SUPER_ADMIN_UID = '2ae3bdd8-bb21-4ffe-a787-6c204b1e40b4';

async function getVerifiedUploadSession(supabase, bucket) {
  const publicCfg = getSupabasePublicConfig();
  let supabaseHostname = null;
  try {
    supabaseHostname = publicCfg?.url ? new URL(publicCfg.url).hostname : null;
  } catch {
    supabaseHostname = null;
  }

  const {
    data: { session },
    error: sessionErr,
  } = await supabase.auth.getSession();

  const initialUserId = session?.user?.id || null;
  const diagBase = {
    hasSession: Boolean(session),
    isAuthenticated: Boolean(initialUserId),
    sessionUserId: initialUserId,
    sessionEmail: session?.user?.email || null,
    matchesExpectedAdminUuid: initialUserId === EXPECTED_SUPER_ADMIN_UID,
    supabaseHostname,
    bucketId: bucket,
  };

  if (sessionErr || !session?.access_token) {
    console.info('[Storage Upload Auth Diagnostics]', {
      ...diagBase,
      sessionError: sessionErr?.message || null,
    });
    return {
      ok: false,
      session: null,
      error: 'Authentication required. Please sign in to the Admin Portal before uploading.',
    };
  }

  let activeSession = session;
  const expiresAtMs = activeSession.expires_at ? activeSession.expires_at * 1000 : 0;
  if (!expiresAtMs || expiresAtMs <= Date.now() + 60_000) {
    const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
    if (refreshErr || !refreshed?.session?.access_token) {
      console.info('[Storage Upload Auth Diagnostics]', {
        ...diagBase,
        refreshFailed: true,
        refreshError: refreshErr?.message || 'Unable to refresh expired session.',
      });
      return {
        ok: false,
        session: null,
        error: 'Your administrator session expired and could not be refreshed. Please sign in again.',
      };
    }
    activeSession = refreshed.session;
  }

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser(activeSession.access_token);

  const verifiedUserId = user?.id || activeSession.user?.id || null;
  console.info('[Storage Upload Auth Diagnostics]', {
    hasSession: Boolean(activeSession),
    isAuthenticated: Boolean(user?.id),
    sessionUserId: verifiedUserId,
    sessionEmail: user?.email || activeSession.user?.email || null,
    matchesExpectedAdminUuid: verifiedUserId === EXPECTED_SUPER_ADMIN_UID,
    supabaseHostname,
    bucketId: bucket,
    authCheckError: userErr?.message || null,
  });

  if (userErr || !user?.id || user.id !== activeSession.user?.id) {
    return {
      ok: false,
      session: null,
      error: 'Unable to verify active administrator token with Supabase Auth. Please sign out and sign in again.',
    };
  }

  return { ok: true, session: activeSession, error: null };
}

/**
 * Uploads a validated file to Supabase Storage.
 * Emits genuine byte-level progress via XHR when running in browser.
 * Never simulates progress or success; requires live Supabase configuration & verified active session.
 */
export async function uploadMediaFile({ bucket, folder, file, onProgress }) {
  const validation = validateMediaFile(file, bucket);
  if (!validation.valid) {
    return { ok: false, error: validation.error, path: null, publicUrl: null };
  }

  const supabase = await getSupabaseClient();
  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      error: 'Supabase is not configured. Upload requires live credentials.',
      path: null,
      publicUrl: null,
    };
  }

  const preparedFile =
    bucket !== STORAGE_BUCKETS.WEDDING_VIDEOS
      ? await optimizeImageForUpload(file, bucket)
      : file;

  const sessionCheck = await getVerifiedUploadSession(supabase, bucket);
  if (!sessionCheck.ok || !sessionCheck.session) {
    return {
      ok: false,
      error: sessionCheck.error,
      path: null,
      publicUrl: null,
    };
  }

  const storagePath = buildUniqueStoragePath({
    folder,
    fileName: preparedFile.name,
  });

  const publicCfg = getSupabasePublicConfig();
  if (
    typeof XMLHttpRequest !== 'undefined' &&
    typeof onProgress === 'function' &&
    publicCfg
  ) {
    onProgress(0);
    const xhrRes = await uploadViaXhrWithProgress({
      url: publicCfg.url,
      anonKey: publicCfg.anonKey,
      accessToken: sessionCheck.session.access_token,
      bucket,
      storagePath,
      file: preparedFile,
      onProgress,
    });

    if (xhrRes.ok) {
      return {
        ok: true,
        path: storagePath,
        publicUrl: getPublicStorageUrl(bucket, storagePath),
        error: null,
      };
    }

    const isAuthOrRlsRejection =
      xhrRes.status === 401 ||
      xhrRes.status === 403 ||
      /row-level security|unauthorized|jwt/i.test(xhrRes.error || '');

    if (!isAuthOrRlsRejection) {
      return {
        ok: false,
        error: xhrRes.error,
        path: null,
        publicUrl: null,
      };
    }

    // Refresh token once and retry via official Supabase Storage client before failing
    await supabase.auth.refreshSession().catch(() => {});
  }

  const { error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, preparedFile, {
      cacheControl: '3600',
      upsert: false,
      contentType: preparedFile.type || undefined,
    });

  if (error) {
    return {
      ok: false,
      error: error.message,
      path: null,
      publicUrl: null,
    };
  }

  if (typeof onProgress === 'function') onProgress(100);
  return {
    ok: true,
    path: storagePath,
    publicUrl: getPublicStorageUrl(bucket, storagePath),
    error: null,
  };
}

/**
 * Deletes one or more storage objects from a bucket cleanly.
 */
export async function deleteStorageFiles(bucket, storagePaths) {
  const cleanPaths = (Array.isArray(storagePaths) ? storagePaths : [storagePaths])
    .filter((p) => typeof p === 'string' && p.trim().length > 0);

  if (cleanPaths.length === 0) {
    return { ok: true, removedCount: 0, error: null };
  }

  const supabase = await getSupabaseClient();
  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      removedCount: 0,
      error: 'Supabase is not configured. Storage cleanup requires live credentials.',
    };
  }

  const { error } = await supabase.storage.from(bucket).remove(cleanPaths);
  if (error) {
    return { ok: false, removedCount: 0, error: error.message };
  }

  return { ok: true, removedCount: cleanPaths.length, error: null };
}
