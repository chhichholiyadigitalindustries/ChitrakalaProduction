import { supabase } from '../../lib/supabaseClient.js';
import {
  STORAGE_BUCKETS,
  deleteStorageFiles,
  resolveStorageImageUrl,
  uploadMediaFile,
  validateMediaFile,
} from '../storageService.js';
import { requireSupabaseAdmin, slugify } from './adminDashboardService.js';

export const MIN_ALBUM_PHOTOS = 5;
export const MAX_ALBUM_PHOTOS = 10;

function formatAlbumDbError(error, fallback = 'Database request failed.') {
  if (!error) return fallback;
  const msg = String(error.message || fallback);
  if (error.code === '23505' || msg.includes('albums_slug_key')) {
    return 'An album with this title or URL slug already exists. Adjust the Album Title or Website URL Slug.';
  }
  if (msg.includes('Bucket not found') || msg.includes('NoSuchBucket')) {
    return 'Storage bucket "wedding-photos" does not exist yet. Run supabase/STORAGE_WEDDING_PHOTOS_SETUP.sql in Supabase SQL Editor.';
  }
  return msg;
}

export function validateAlbumPhotoSelection(files, existingCountOrSlots = 0) {
  const incoming = Array.from(files || []);
  const existingSlots = Array.isArray(existingCountOrSlots)
    ? existingCountOrSlots
    : [];
  const existingCount = Array.isArray(existingCountOrSlots)
    ? existingSlots.length
    : Number(existingCountOrSlots) || 0;

  const existingFingerprints = new Set(
    existingSlots
      .filter((s) => s.file)
      .map((s) => `${s.file.name}:${s.file.size}:${s.file.lastModified}`)
  );

  const availableSlots = Math.max(0, MAX_ALBUM_PHOTOS - existingCount);
  const validFiles = [];
  const errors = [];

  if (incoming.length > availableSlots) {
    errors.push(
      `Each album allows up to ${MAX_ALBUM_PHOTOS} photos. You can add ${availableSlots} more photo${availableSlots === 1 ? '' : 's'}.`
    );
  }

  for (const file of incoming.slice(0, availableSlots)) {
    const fp = `${file.name}:${file.size}:${file.lastModified}`;
    if (existingFingerprints.has(fp)) {
      errors.push(`"${file.name}" is already selected in this album.`);
      continue;
    }
    const check = validateMediaFile(file, STORAGE_BUCKETS.WEDDING_PHOTOS);
    if (!check.valid) {
      errors.push(check.error);
    } else {
      existingFingerprints.add(fp);
      validFiles.push(file);
    }
  }

  return { validFiles, errors };
}

function sortPhotos(rows) {
  return [...(rows || [])]
    .sort(
      (a, b) =>
        (a.display_order ?? 0) - (b.display_order ?? 0) ||
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
    )
    .map((photo) => ({
      ...photo,
      image_url: resolveStorageImageUrl(
        photo.image_url || photo.image_path || photo.storage_path,
        STORAGE_BUCKETS.WEDDING_PHOTOS
      ),
      image_title: photo.image_title || photo.image_alt || '',
    }));
}

function normalizeAlbumRow(row) {
  const photos = sortPhotos(row.album_images);
  return {
    ...row,
    is_published: Boolean(row.is_published || row.status === 'published'),
    event_date: row.event_date || row.wedding_date || null,
    event_location: row.event_location || row.location || null,
    cover_image: resolveStorageImageUrl(
      row.cover_image || row.cover_image_path || row.cover_storage_path,
      STORAGE_BUCKETS.WEDDING_PHOTOS
    ),
    photos,
    imageCount: photos.length,
  };
}

export async function listAdminAlbums() {
  const guard = requireSupabaseAdmin('load albums');
  if (!guard.ok) return { data: [], error: null, configured: false };

  const { data, error } = await supabase
    .from('albums')
    .select(
      `
      *,
      album_images (
        id,
        album_id,
        image_url,
        image_path,
        storage_path,
        image_title,
        image_alt,
        image_description,
        aspect_ratio,
        display_order,
        is_featured,
        created_at
      )
    `
    )
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message, configured: true };

  return { data: (data || []).map(normalizeAlbumRow), error: null, configured: true };
}

export async function getAdminAlbumById(id) {
  const guard = requireSupabaseAdmin('load this album');
  if (!guard.ok) return { ok: false, data: null, error: guard.error };

  const { data, error } = await supabase
    .from('albums')
    .select(
      `
      *,
      album_images (
        id,
        album_id,
        image_url,
        image_path,
        storage_path,
        image_title,
        image_alt,
        image_description,
        aspect_ratio,
        display_order,
        is_featured,
        created_at
      )
    `
    )
    .eq('id', id)
    .single();

  if (error) return { ok: false, data: null, error: error.message };

  return {
    ok: true,
    data: normalizeAlbumRow(data),
    error: null,
  };
}

export async function createAdminAlbum(payload) {
  const guard = requireSupabaseAdmin('create an album');
  if (!guard.ok) return { ok: false, error: guard.error };

  const slug = slugify(payload.slug || payload.title);
  if (!payload.title?.trim() || !slug) {
    return { ok: false, error: 'Album title and valid slug are required.' };
  }

  // New albums always start as Draft until 5-10 photos are uploaded to Storage
  const row = {
    title: payload.title.trim(),
    slug,
    couple_names: payload.couple_names?.trim() || null,
    description: payload.description?.trim() || null,
    event_date: payload.event_date || null,
    event_location: payload.event_location?.trim() || null,
    category: payload.category,
    cover_image: payload.cover_image?.trim() || null,
    cover_storage_path: payload.cover_storage_path?.trim() || null,
    is_featured: Boolean(payload.is_featured),
    is_published: false,
    display_order: Number(payload.display_order) || 0,
  };

  const { data, error } = await supabase
    .from('albums')
    .insert([row])
    .select()
    .single();

  if (error) return { ok: false, error: formatAlbumDbError(error) };
  return { ok: true, data, error: null };
}

export async function updateAdminAlbum(id, payload) {
  const guard = requireSupabaseAdmin('update this album');
  if (!guard.ok) return { ok: false, error: guard.error };

  const slug = slugify(payload.slug || payload.title);
  if (!payload.title?.trim() || !slug) {
    return { ok: false, error: 'Album title and valid slug are required.' };
  }

  if (payload.is_published) {
    const { count, error: countErr } = await supabase
      .from('album_images')
      .select('id', { head: true, count: 'exact' })
      .eq('album_id', id);

    if (countErr) return { ok: false, error: countErr.message };
    if ((count ?? 0) < MIN_ALBUM_PHOTOS || (count ?? 0) > MAX_ALBUM_PHOTOS) {
      return {
        ok: false,
        error: `Albums must have between ${MIN_ALBUM_PHOTOS} and ${MAX_ALBUM_PHOTOS} uploaded photos before publishing (currently ${count ?? 0}).`,
      };
    }
  }

  const updates = {
    title: payload.title.trim(),
    slug,
    couple_names: payload.couple_names?.trim() || null,
    description: payload.description?.trim() || null,
    event_date: payload.event_date || null,
    event_location: payload.event_location?.trim() || null,
    category: payload.category,
    cover_image: payload.cover_image?.trim() || null,
    cover_storage_path: payload.cover_storage_path?.trim() || null,
    is_featured: Boolean(payload.is_featured),
    is_published: Boolean(payload.is_published),
    display_order: Number(payload.display_order) || 0,
  };

  const { data, error } = await supabase
    .from('albums')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) return { ok: false, error: formatAlbumDbError(error) };
  return { ok: true, data, error: null };
}

export async function uploadSingleAlbumPhoto({
  albumId,
  albumSlug,
  file,
  imageTitle,
  imageDescription,
  aspectRatio = '4/5',
  displayOrder = 0,
  onProgress,
}) {
  const guard = requireSupabaseAdmin('upload album photographs');
  if (!guard.ok) return { ok: false, data: null, error: guard.error };

  if (!albumId) {
    return { ok: false, data: null, error: 'Album ID is required before uploading photos.' };
  }

  const { count, error: countErr } = await supabase
    .from('album_images')
    .select('id', { head: true, count: 'exact' })
    .eq('album_id', albumId);

  if (countErr) return { ok: false, data: null, error: countErr.message };
  if ((count ?? 0) >= MAX_ALBUM_PHOTOS) {
    return {
      ok: false,
      data: null,
      error: `This album already has the maximum of ${MAX_ALBUM_PHOTOS} photographs.`,
    };
  }

  const folder = `albums-${albumSlug || albumId}`;
  const uploadRes = await uploadMediaFile({
    bucket: STORAGE_BUCKETS.WEDDING_PHOTOS,
    folder,
    file,
    onProgress,
  });

  if (!uploadRes.ok) {
    return { ok: false, data: null, error: uploadRes.error };
  }

  const defaultTitle =
    imageTitle?.trim() ||
    file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
    'Wedding Frame';

  const { data, error: dbErr } = await supabase
    .from('album_images')
    .insert([
      {
        album_id: albumId,
        image_url: uploadRes.publicUrl,
        image_path: uploadRes.path,
        storage_path: uploadRes.path,
        image_title: defaultTitle,
        image_alt: defaultTitle,
        image_description: imageDescription?.trim() || null,
        aspect_ratio: aspectRatio || '4/5',
        display_order: Number(displayOrder) || 0,
      },
    ])
    .select()
    .single();

  if (dbErr) {
    // Roll back Storage object so orphaned files are not left behind
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [uploadRes.path]);
    return { ok: false, data: null, error: formatAlbumDbError(dbErr) };
  }

  return { ok: true, data, error: null };
}

export async function replaceAlbumPhoto({
  albumId,
  albumSlug,
  oldPhoto,
  newFile,
  imageTitle,
  wasCover = false,
  onProgress,
}) {
  const guard = requireSupabaseAdmin('replace an album photograph');
  if (!guard.ok) return { ok: false, data: null, error: guard.error };

  const folder = `albums-${albumSlug || albumId}`;
  const uploadRes = await uploadMediaFile({
    bucket: STORAGE_BUCKETS.WEDDING_PHOTOS,
    folder,
    file: newFile,
    onProgress,
  });

  if (!uploadRes.ok) {
    return { ok: false, data: null, error: uploadRes.error };
  }

  const cleanTitle =
    imageTitle?.trim() ||
    newFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
    oldPhoto.image_title ||
    'Wedding Frame';

  const { data: updatedPhoto, error: updateErr } = await supabase
    .from('album_images')
    .update({
      image_url: uploadRes.publicUrl,
      image_path: uploadRes.path,
      storage_path: uploadRes.path,
      image_title: cleanTitle,
      image_alt: cleanTitle,
    })
    .eq('id', oldPhoto.id)
    .select()
    .single();

  if (updateErr) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [uploadRes.path]);
    return { ok: false, data: null, error: formatAlbumDbError(updateErr) };
  }

  if (wasCover) {
    await supabase
      .from('albums')
      .update({
        cover_image: uploadRes.publicUrl,
        cover_storage_path: uploadRes.path,
      })
      .eq('id', albumId);
  }

  if (oldPhoto.storage_path) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [
      oldPhoto.storage_path,
    ]);
  }

  return { ok: true, data: updatedPhoto, error: null };
}

export async function removeAlbumPhoto({ albumId, photo, currentCoverUrl }) {
  const guard = requireSupabaseAdmin('remove this photograph');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { error: deleteErr } = await supabase
    .from('album_images')
    .delete()
    .eq('id', photo.id);

  if (deleteErr) return { ok: false, error: deleteErr.message };

  if (photo.storage_path) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, [
      photo.storage_path,
    ]);
  }

  const { data: remaining } = await supabase
    .from('album_images')
    .select('id, image_url, storage_path, display_order')
    .eq('album_id', albumId)
    .order('display_order', { ascending: true });

  const remainingList = remaining || [];
  const albumPatch = {};

  if (currentCoverUrl && currentCoverUrl === photo.image_url) {
    albumPatch.cover_image = remainingList[0]?.image_url || null;
    albumPatch.cover_storage_path = remainingList[0]?.storage_path || null;
  }

  if (remainingList.length < MIN_ALBUM_PHOTOS) {
    albumPatch.is_published = false;
  }

  if (Object.keys(albumPatch).length > 0) {
    await supabase.from('albums').update(albumPatch).eq('id', albumId);
  }

  return { ok: true, remainingCount: remainingList.length, error: null };
}

export async function setAlbumCoverPhoto({ albumId, photo }) {
  const guard = requireSupabaseAdmin('set the album cover');
  if (!guard.ok) return { ok: false, error: guard.error };

  const { data, error } = await supabase
    .from('albums')
    .update({
      cover_image: photo.image_url,
      cover_storage_path: photo.storage_path || null,
    })
    .eq('id', albumId)
    .select()
    .single();

  if (error) return { ok: false, error: formatAlbumDbError(error) };
  return { ok: true, data, error: null };
}

export async function syncAlbumPhotoOrderAndMeta(orderedPhotos) {
  const guard = requireSupabaseAdmin('save photo order');
  if (!guard.ok) return { ok: false, error: guard.error };

  const results = await Promise.all(
    orderedPhotos.map((item, idx) =>
      supabase
        .from('album_images')
        .update({
          display_order: idx,
          image_title: item.image_title?.trim() || null,
        })
        .eq('id', item.id)
    )
  );

  const failed = results.find((r) => r.error);
  if (failed) return { ok: false, error: failed.error.message };
  return { ok: true, error: null };
}

export async function toggleAlbumPublished(album, nextPublished) {
  const guard = requireSupabaseAdmin(
    nextPublished ? 'publish this album' : 'unpublish this album'
  );
  if (!guard.ok) return { ok: false, error: guard.error };

  if (nextPublished) {
    const { data: imgs, error: imgsErr } = await supabase
      .from('album_images')
      .select('id, image_url, storage_path, display_order')
      .eq('album_id', album.id)
      .order('display_order', { ascending: true });

    if (imgsErr) return { ok: false, error: imgsErr.message };
    const count = imgs?.length ?? 0;
    if (count < MIN_ALBUM_PHOTOS || count > MAX_ALBUM_PHOTOS) {
      return {
        ok: false,
        error: `Albums require ${MIN_ALBUM_PHOTOS}–${MAX_ALBUM_PHOTOS} photos before publishing (currently ${count}).`,
      };
    }

    const coverUrl = album.cover_image || imgs[0]?.image_url || null;
    const coverPath = album.cover_storage_path || imgs[0]?.storage_path || null;

    const { data, error } = await supabase
      .from('albums')
      .update({
        is_published: true,
        cover_image: coverUrl,
        cover_storage_path: coverPath,
      })
      .eq('id', album.id)
      .select()
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, data, error: null };
  }

  const { data, error } = await supabase
    .from('albums')
    .update({ is_published: false })
    .eq('id', album.id)
    .select()
    .single();

  if (error) return { ok: false, error: formatAlbumDbError(error) };
  return { ok: true, data, error: null };
}

export async function deleteAdminAlbum(id) {
  const guard = requireSupabaseAdmin('delete this album');
  if (!guard.ok) return { ok: false, error: guard.error };

  const [{ data: albumRow }, { data: photoRows }] = await Promise.all([
    supabase
      .from('albums')
      .select('cover_storage_path')
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('album_images')
      .select('storage_path')
      .eq('album_id', id),
  ]);

  const { error } = await supabase.from('albums').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };

  const photoPaths = (photoRows || [])
    .map((p) => p.storage_path)
    .filter(Boolean);
  if (albumRow?.cover_storage_path && !photoPaths.includes(albumRow.cover_storage_path)) {
    photoPaths.push(albumRow.cover_storage_path);
  }

  if (photoPaths.length > 0) {
    await deleteStorageFiles(STORAGE_BUCKETS.WEDDING_PHOTOS, photoPaths);
  }

  return { ok: true, error: null };
}
