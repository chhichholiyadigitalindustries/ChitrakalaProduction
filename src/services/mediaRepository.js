import {
  ABOUT_EDITORIAL_GALLERY,
  HERO_PLACEHOLDER,
  HOME_INTRO_DIPTYCH,
  HOME_STUDIO_PHOTO,
  PHILOSOPHY_EMOTION_PHOTO,
  STUDIO_CRAFT_PLACEHOLDER,
  VERIFIED_TESTIMONIALS,
} from '../data/placeholderMedia.js';
import {
  fetchAlbumBySlug,
  fetchFeaturedAlbum,
  fetchPublishedAlbums,
} from './albumService.js';
import { fetchFeaturedFilm, fetchPublishedFilms } from './filmService.js';
import { fetchFeaturedGalleryPlates } from './galleryService.js';
import { fetchActiveServices } from './serviceService.js';
import { fetchPublicSettings } from './settingsService.js';

export async function getHeroMedia() {
  const settingsRes = await fetchPublicSettings();
  const customHero = settingsRes.data?.hero_media;
  if (customHero?.image_url) {
    return {
      id: 'hero-settings',
      src: customHero.image_url,
      fallbackSrc: HERO_PLACEHOLDER.fallbackSrc,
      alt: customHero.alt || HERO_PLACEHOLDER.alt,
      aspectRatio: '16/9',
      isPlaceholder: false,
      placeholderLabel: null,
    };
  }
  return HERO_PLACEHOLDER;
}

export async function getHomeIntroDiptych() {
  return HOME_INTRO_DIPTYCH;
}

export async function getFeaturedStories() {
  return fetchFeaturedGalleryPlates();
}

export async function getPhilosophyPhoto() {
  return PHILOSOPHY_EMOTION_PHOTO;
}

export async function getHomeStudioPhoto() {
  return HOME_STUDIO_PHOTO;
}

export async function getStudioCraftMedia() {
  return STUDIO_CRAFT_PLACEHOLDER;
}

export async function getAboutGallery() {
  return ABOUT_EDITORIAL_GALLERY;
}

export async function getWeddingAlbums({ category = 'All Stories' } = {}) {
  return fetchPublishedAlbums({ category });
}

export async function getFeaturedAlbum() {
  return fetchFeaturedAlbum();
}

export async function getAlbumBySlug(slug) {
  const res = await fetchAlbumBySlug(slug);
  if (res.error || !res.data) return res;

  let linkedFilm = null;
  if (res.data.album.filmId) {
    const filmsRes = await fetchPublishedFilms({ category: 'All Films' });
    linkedFilm =
      filmsRes.data.find((f) => f.id === res.data.album.filmId) || null;
  }

  return {
    ...res,
    data: {
      ...res.data,
      linkedFilm,
    },
  };
}

export async function getFilmItems({ category = 'All Films' } = {}) {
  return fetchPublishedFilms({ category });
}

export async function getFeaturedFilm() {
  return fetchFeaturedFilm();
}

export async function getStudioServices() {
  return fetchActiveServices();
}

export async function getTestimonials() {
  return VERIFIED_TESTIMONIALS;
}
