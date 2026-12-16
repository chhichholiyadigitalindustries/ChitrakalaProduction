import { publicAsset } from '../config/seo.js';
import { FILM_PLACEHOLDERS } from '../data/placeholderMedia.js';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js';

function mapDbFilmRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    featured: Boolean(row.is_featured),
    title: row.title,
    coupleNames: row.couple_names || null,
    duration: 'Studio Film',
    format: 'HD / 4K Stream',
    thumbnailSrc: row.thumbnail_url || publicAsset('/placeholders/film-frame-aerial.svg'),
    posterSrc: row.thumbnail_url || publicAsset('/placeholders/film-frame-aerial.svg'),
    fallbackPoster: publicAsset('/placeholders/film-frame-aerial.svg'),
    posterAlt: `${row.title} — ${row.category}`,
    videoUrl: row.video_url,
    description: row.description || '',
    isPlaceholder: false,
  };
}

export async function fetchPublishedFilms({ category = 'All Films' } = {}) {
  if (!isSupabaseConfigured()) {
    const filtered =
      category === 'All Films'
        ? FILM_PLACEHOLDERS
        : FILM_PLACEHOLDERS.filter((f) => f.category === category);
    return {
      data: filtered,
      source: 'placeholder-preview',
      error: null,
    };
  }

  let query = supabase
    .from('wedding_films')
    .select(
      'id, title, slug, description, couple_names, category, thumbnail_url, video_url, is_featured, is_published, display_order'
    )
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (category !== 'All Films') {
    query = query.eq('category', category);
  }

  const { data, error } = await query;

  if (error) {
    return {
      data: [],
      source: 'supabase',
      error: error.message || 'Unable to load wedding films.',
    };
  }

  const dbFilms = (data || []).map(mapDbFilmRow);
  const sampleFallback =
    category === 'All Films'
      ? FILM_PLACEHOLDERS
      : FILM_PLACEHOLDERS.filter((f) => f.category === category);

  if (dbFilms.length === 0) {
    return {
      data: sampleFallback,
      source: 'studio-showcase',
      error: null,
    };
  }

  return {
    data: dbFilms,
    source: 'supabase',
    error: null,
  };
}

export async function fetchFeaturedFilm() {
  if (!isSupabaseConfigured()) {
    return {
      data: FILM_PLACEHOLDERS.find((f) => f.featured) || FILM_PLACEHOLDERS[0],
      source: 'placeholder-preview',
      error: null,
    };
  }

  const result = await fetchPublishedFilms({ category: 'All Films' });
  if (result.error) {
    return { data: null, source: 'supabase', error: result.error };
  }

  const featured =
    result.data.find((film) => film.featured) || result.data[0] || null;
  return {
    data: featured,
    source: 'supabase',
    error: null,
  };
}

export async function fetchFilmById(filmId) {
  if (!filmId) return { data: null, source: 'none', error: null };

  if (!isSupabaseConfigured()) {
    return {
      data: FILM_PLACEHOLDERS.find((f) => f.id === filmId) || null,
      source: 'placeholder-preview',
      error: null,
    };
  }

  const { data, error } = await supabase
    .from('wedding_films')
    .select(
      'id, title, slug, description, couple_names, category, thumbnail_url, video_url, is_featured, is_published'
    )
    .eq('id', filmId)
    .eq('is_published', true)
    .maybeSingle();

  if (error) {
    return { data: null, source: 'supabase', error: error.message };
  }

  return {
    data: data ? mapDbFilmRow(data) : null,
    source: 'supabase',
    error: null,
  };
}
