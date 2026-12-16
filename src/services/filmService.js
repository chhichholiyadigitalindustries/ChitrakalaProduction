import { publicAsset } from '../config/seo.js';
import { FILM_PLACEHOLDERS } from '../data/placeholderMedia.js';
import { cachedQuery } from '../lib/queryCache.js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseConfig.js';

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

function filterFilmsByCategory(films, category) {
  if (!category || category === 'All Films') return films;
  return films.filter((f) => f.category === category);
}

export async function fetchPublishedFilms({ category = 'All Films' } = {}) {
  if (!isSupabaseConfigured()) {
    return {
      data: filterFilmsByCategory(FILM_PLACEHOLDERS, category),
      source: 'placeholder-preview',
      error: null,
    };
  }

  const allRes = await cachedQuery('films:published:all', async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return { data: FILM_PLACEHOLDERS, source: 'placeholder-preview', error: null };
    }

    const { data, error } = await supabase
      .from('wedding_films')
      .select(
        'id, title, slug, description, couple_names, category, thumbnail_url, video_url, is_featured, is_published, display_order'
      )
      .eq('is_published', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: [],
        source: 'supabase',
        error: error.message || 'Unable to load wedding films.',
      };
    }

    const dbFilms = (data || []).map(mapDbFilmRow);
    if (dbFilms.length === 0) {
      return {
        data: FILM_PLACEHOLDERS,
        source: 'studio-showcase',
        error: null,
      };
    }

    return {
      data: dbFilms,
      source: 'supabase',
      error: null,
    };
  });

  if (allRes.error) return allRes;

  return {
    data: filterFilmsByCategory(allRes.data, category),
    source: allRes.source,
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
    source: result.source,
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

  const allRes = await fetchPublishedFilms({ category: 'All Films' });
  if (!allRes.error && allRes.data.length > 0) {
    const hit = allRes.data.find((f) => f.id === filmId);
    if (hit) {
      return { data: hit, source: allRes.source, error: null };
    }
  }

  const supabase = await getSupabaseClient();
  if (!supabase) return { data: null, source: 'placeholder-preview', error: null };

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
