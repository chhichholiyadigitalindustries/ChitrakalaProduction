/**
 * Normalized studio photography & media catalog for Chitrakala Production.
 * Uses optimized local studio photographs sourced from `assets/` and stored in
 * `public/studio-media/{thumb,full}/<slug>.webp`.
 *
 * Zero fictional client names, testimonials, or wedding dates are invented.
 */

import { publicAsset } from '../config/seo.js';

export const WEDDING_CATEGORIES = [
  'All Stories',
  'Weddings',
  'Pre-Weddings',
  'Engagements',
  'Bridal Portraits',
  'Groom Portraits',
  'Baby & Family',
];

export const FILM_CATEGORIES = [
  'All Films',
  'Wedding Highlights',
  'Wedding Teasers',
  'Pre-Wedding Films',
  'Cinematic Stories',
];

const SAMPLE_LICENSED_VIDEO =
  'https://videos.pexels.com/video-files/3971844/3971844-hd_1920_1080_25fps.mp4';

function studioPlate(
  id,
  slug,
  { title, caption = '', aspectRatio = '4/5', alt, fallbackSrc = '/placeholders/editorial-bridal.svg' }
) {
  return {
    id,
    title,
    caption,
    aspectRatio,
    thumbnailSrc: publicAsset(`/studio-media/thumb/${slug}.webp`),
    fullSrc: publicAsset(`/studio-media/full/${slug}.webp`),
    fallbackSrc: publicAsset(fallbackSrc),
    alt: alt || `${title} — Chitrakala Production`,
    isPlaceholder: false,
  };
}

export const HERO_PLACEHOLDER = {
  id: 'hero-main',
  src: publicAsset('/studio-media/full/5d3a1630.webp'),
  fallbackSrc: publicAsset('/placeholders/hero-ceremony.svg'),
  alt: 'Indian bride smiling beneath an embroidered crimson dupatta veil — Chitrakala Production',
  aspectRatio: '16/9',
  isPlaceholder: false,
  placeholderLabel: null,
};

export const HOME_INTRO_DIPTYCH = [
  {
    id: 'intro-heirloom-details',
    src: publicAsset('/studio-media/thumb/5d3a1620.webp'),
    fallbackSrc: publicAsset('/placeholders/ritual-detail.svg'),
    alt: 'Dramatic bridal jewelry, kundan necklace, and mehndi detail in chiaroscuro light',
    title: 'Heirloom Gold & Stillness',
    meta: 'Study I',
    aspectRatio: '3/2',
    isPlaceholder: false,
  },
  {
    id: 'intro-courtyard-teal',
    src: publicAsset('/studio-media/thumb/cps-2422.webp'),
    fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
    alt: 'Bridal portrait in teal handloom attire nestled in evening garden foliage',
    title: 'Evening Courtyard Light',
    meta: 'Study II',
    aspectRatio: '4/5',
    isPlaceholder: false,
  },
];

export const PHILOSOPHY_EMOTION_PHOTO = {
  id: 'philosophy-emotion',
  src: publicAsset('/studio-media/thumb/5d3a1654.webp'),
  fallbackSrc: publicAsset('/placeholders/ritual-detail.svg'),
  alt: 'Monochrome portrait of an Indian bride veiled in quiet shadow',
  title: 'Shadow, Breath & Poise',
  meta: 'Studio Archive · Plate',
  aspectRatio: '4/5',
  isPlaceholder: false,
};

export const HOME_STUDIO_PHOTO = {
  id: 'studio-home-01',
  src: publicAsset('/studio-media/thumb/cps-2432.webp'),
  fallbackSrc: publicAsset('/placeholders/studio-craft.svg'),
  alt: 'Bridal portrait standing beside heritage sandstone arches in warm afternoon sun',
  title: 'Sandstone & Heritage',
  meta: 'Chitrakala Production',
  aspectRatio: '4/5',
  isPlaceholder: false,
};

export const STUDIO_CRAFT_PLACEHOLDER = {
  id: 'studio-craft-01',
  src: publicAsset('/studio-media/thumb/dsc-2094.webp'),
  fallbackSrc: publicAsset('/placeholders/studio-craft.svg'),
  alt: 'Golden backlit Indian bridal profile framed inside embroidered dupatta',
  aspectRatio: '4/5',
  isPlaceholder: false,
};

export const ABOUT_EDITORIAL_GALLERY = [
  {
    id: 'about-frame-01',
    src: publicAsset('/studio-media/thumb/9i1a1098-1.webp'),
    fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
    alt: 'Editorial portrait in satin gloves and layered pearls under studio lighting',
    title: 'Classic Glamour Study',
    meta: 'Studio Lighting I',
    aspectRatio: '4/5',
    isPlaceholder: false,
  },
  {
    id: 'about-frame-02',
    src: publicAsset('/studio-media/thumb/9i1a1197.webp'),
    fallbackSrc: publicAsset('/placeholders/studio-craft.svg'),
    alt: 'Contemporary editorial portrait with hat and layered pearls',
    title: 'Light & Form',
    meta: 'Studio Lighting II',
    aspectRatio: '4/5',
    isPlaceholder: false,
  },
];

export const FILM_PLACEHOLDERS = [
  {
    id: 'film-story-01',
    category: 'Cinematic Stories',
    featured: true,
    title: 'Beneath the Crimson Veil',
    duration: 'Sample Reel · 1080p',
    format: '2.39:1 Cinema · Sample Video Stream',
    thumbnailSrc: publicAsset('/studio-media/thumb/5d3a1630.webp'),
    posterSrc: publicAsset('/studio-media/full/5d3a1630.webp'),
    fallbackPoster: publicAsset('/placeholders/film-frame-aerial.svg'),
    posterAlt: 'Crimson veil wedding film cover — Chitrakala Production',
    videoUrl: SAMPLE_LICENSED_VIDEO,
    description:
      'A ceremonial wedding film shaped around quiet getting-ready pauses, natural laughter, and family warmth.',
    isPlaceholder: true,
  },
  {
    id: 'film-highlight-01',
    category: 'Wedding Highlights',
    featured: false,
    title: 'Polki, Silk & Candlelight',
    duration: 'Sample Reel · 1080p',
    format: '16:9 Cinema · Sample Video Stream',
    thumbnailSrc: publicAsset('/studio-media/thumb/5d3a1620.webp'),
    posterSrc: publicAsset('/studio-media/full/5d3a1620.webp'),
    fallbackPoster: publicAsset('/placeholders/hero-ceremony.svg'),
    posterAlt: 'Bridal heirloom jewelry film cover — Chitrakala Production',
    videoUrl: SAMPLE_LICENSED_VIDEO,
    description:
      'Fine bridal details, morning preparations, and evening celebrations cut to an unhurried cinema rhythm.',
    isPlaceholder: true,
  },
  {
    id: 'film-teaser-01',
    category: 'Wedding Teasers',
    featured: false,
    title: 'Glances Before the Pheras',
    duration: 'Sample Teaser · 1080p',
    format: '16:9 Teaser · Sample Video Stream',
    thumbnailSrc: publicAsset('/studio-media/thumb/dsc-2086.webp'),
    posterSrc: publicAsset('/studio-media/full/dsc-2086.webp'),
    fallbackPoster: publicAsset('/placeholders/ritual-detail.svg'),
    posterAlt: 'Bridal matha-patti close-up teaser cover — Chitrakala Production',
    videoUrl: SAMPLE_LICENSED_VIDEO,
    description:
      'Brief atmospheric glimpses of anticipation, ornament, and quiet emotion before stepping into the mandap.',
    isPlaceholder: true,
  },
  {
    id: 'film-prewedding-01',
    category: 'Pre-Wedding Films',
    featured: false,
    title: 'Sandstone Courtyard',
    duration: 'Sample Reel · 1080p',
    format: '2.39:1 Cinema · Sample Video Stream',
    thumbnailSrc: publicAsset('/studio-media/thumb/cps-2432.webp'),
    posterSrc: publicAsset('/studio-media/full/cps-2432.webp'),
    fallbackPoster: publicAsset('/placeholders/prewedding-architectural.svg'),
    posterAlt: 'Sandstone heritage courtyard film cover — Chitrakala Production',
    videoUrl: SAMPLE_LICENSED_VIDEO,
    description:
      'Natural-light motion portraits framed against timeless Indian stonework before wedding week begins.',
    isPlaceholder: true,
  },
];

export const WEDDING_ALBUMS = [
  {
    id: 'album-sacred-fire',
    slug: 'sacred-fire-and-vows',
    title: 'Crimson Veil & Sanctuary',
    category: 'Weddings',
    featured: true,
    coupleNames: null,
    weddingDate: null,
    location: null,
    layoutRole: 'lead',
    coverImage: {
      thumbnailSrc: publicAsset('/studio-media/thumb/5d3a1630.webp'),
      fullSrc: publicAsset('/studio-media/full/5d3a1630.webp'),
      fallbackSrc: publicAsset('/placeholders/hero-ceremony.svg'),
      alt: 'Indian bride beneath crimson embroidered veil — Chitrakala Production',
      aspectRatio: '3/2',
    },
    description:
      'From morning makeup brushes and quiet mirror reflections to crimson silk and backlit veil portraits captured inside the bridal suite.',
    filmId: 'film-story-01',
    isPlaceholder: false,
    photos: [
      studioPlate('cv-01', '5d3a1630', {
        title: 'Beneath the Crimson Veil',
        caption: 'Soft afternoon warmth through hand-embroidered crimson silk.',
        aspectRatio: '3/2',
      }),
      studioPlate('cv-02', '5d3a1620', {
        title: 'Kundan & Crimson Light',
        caption: 'Heirloom bridal jewelry emerging from chiaroscuro shadow.',
        aspectRatio: '3/2',
      }),
      studioPlate('cv-03', '5d3a0261', {
        title: 'Final Touches',
        caption: 'Quiet concentration in the dressing room before guests arrive.',
        aspectRatio: '4/5',
      }),
      studioPlate('cv-04', '5d3a0266', {
        title: 'Stillness at the Mirror',
        caption: 'Soft daylight framing delicate pearl and nath details.',
        aspectRatio: '4/5',
      }),
      studioPlate('cv-05', '5d3a1612', {
        title: 'Calm Before the Walk',
        caption: 'Deep shadow isolating handcrafted embroidery and quiet poise.',
        aspectRatio: '4/5',
      }),
      studioPlate('cv-06', '5d3a1637', {
        title: 'Crimson Sanctuary',
        caption: 'Framed through translucent crimson folds in intimate studio light.',
        aspectRatio: '4/5',
      }),
      studioPlate('cv-07', '5d3a1654', {
        title: 'Monochrome Study',
        caption: 'Sculpted monochrome profile preserving expression over ornament.',
        aspectRatio: '4/5',
      }),
      studioPlate('cv-08', 'dsc-2058', {
        title: 'A Candid Smile',
        caption: 'Laughter breaking through between formal bridal portraits.',
        aspectRatio: '4/5',
      }),
      studioPlate('cv-09', 'dsc-2094', {
        title: 'Golden Rim Light',
        caption: 'Warm evening light catching metallic zardozi trim.',
        aspectRatio: '4/5',
      }),
      studioPlate('cv-10', 'dsc-2108', {
        title: 'Full Bridal Silhouette',
        caption: 'Standing framed within dark wood panels ahead of the entry.',
        aspectRatio: '4/5',
      }),
    ],
  },
  {
    id: 'album-bridal-quarters',
    slug: 'bridal-quarters-monograph',
    title: 'Inside the Bridal Quarters',
    category: 'Weddings',
    featured: false,
    coupleNames: null,
    weddingDate: null,
    location: null,
    layoutRole: 'tall',
    coverImage: {
      thumbnailSrc: publicAsset('/studio-media/thumb/dsc-2086.webp'),
      fullSrc: publicAsset('/studio-media/full/dsc-2086.webp'),
      fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
      alt: 'Close-up portrait of bridal matha-patti and serene expression',
      aspectRatio: '3/2',
    },
    description:
      'Intimate doorway frames, henna-stained hands, and slow-shutter motion studies documenting the hours leading into ceremony night.',
    filmId: 'film-highlight-01',
    isPlaceholder: false,
    photos: [
      studioPlate('bq-01', 'dsc-2086', {
        title: 'Adorned in Stillness',
        caption: 'Tightly framed matha-patti detail and calm breath before entry.',
        aspectRatio: '3/2',
      }),
      studioPlate('bq-02', 'dsc-1989', {
        title: 'French Doors & Silk',
        caption: 'Full circular lehenga spread against cool evening doorway glass.',
        aspectRatio: '4/5',
      }),
      studioPlate('bq-03', 'dsc-2013', {
        title: 'Henna & Maang-Tikka',
        caption: 'Intricate bridal mehndi framing an expectant smile.',
        aspectRatio: '4/5',
      }),
      studioPlate('bq-04', 'dsc-2024', {
        title: 'Window Glow',
        caption: 'Natural warmth streaming into a quiet side corridor.',
        aspectRatio: '4/5',
      }),
      studioPlate('bq-05', 'dsc-2045', {
        title: 'Movement in Time',
        caption: 'Slow-shutter study capturing silk, light, and passing rhythm.',
        aspectRatio: '4/5',
      }),
      studioPlate('bq-06', 'dsc-2051', {
        title: 'Along the Corridor',
        caption: 'Warm amber spotlight across rich woven embroidery.',
        aspectRatio: '4/5',
      }),
      studioPlate('bq-07', 'dsc-2089', {
        title: 'Drape & Grace',
        caption: 'Full crimson veil flowing beside paneled corridors.',
        aspectRatio: '4/5',
      }),
      studioPlate('bq-08', 'dsc-2099', {
        title: 'Classic Portrait',
        caption: 'Balanced centered composition honoring traditional attire.',
        aspectRatio: '4/5',
      }),
    ],
  },
  {
    id: 'album-polki-bridal',
    slug: 'polki-silk-and-shadow',
    title: 'Polki, Silk & Shadow',
    category: 'Bridal Portraits',
    featured: false,
    coupleNames: null,
    weddingDate: null,
    location: null,
    layoutRole: 'wide',
    coverImage: {
      thumbnailSrc: publicAsset('/studio-media/thumb/dsc-2066.webp'),
      fullSrc: publicAsset('/studio-media/full/dsc-2066.webp'),
      fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
      alt: 'Radiant bridal portrait highlighting polki necklace and nath',
      aspectRatio: '4/5',
    },
    description:
      'Focused bridal portraiture built around natural eye contact, handwoven fabrics, and sculptural low-key lighting.',
    filmId: null,
    isPlaceholder: false,
    photos: [
      studioPlate('ps-01', 'dsc-2066', {
        title: 'Polki Radiance',
        caption: 'Warm portrait emphasizing kundan stone work and gentle expression.',
        aspectRatio: '4/5',
      }),
      studioPlate('ps-02', 'dsc-2053', {
        title: 'Doorway Silhouette',
        caption: 'Long vertical lines along quiet wooden doors.',
        aspectRatio: '4/5',
      }),
      studioPlate('ps-03', 'dsc-2056', {
        title: 'Evening Poise',
        caption: 'Soft directional light against deep charcoal interiors.',
        aspectRatio: '4/5',
      }),
      studioPlate('ps-04', 'dsc-2059', {
        title: 'Smile & Ornament',
        caption: 'Close composition capturing nath chain and heartfelt joy.',
        aspectRatio: '4/5',
      }),
      studioPlate('ps-05', '5d3a0261', {
        title: 'Dressing Room Ritual',
        caption: 'Final eye makeup accents before the bridal veil settles.',
        aspectRatio: '4/5',
      }),
      studioPlate('ps-06', '5d3a1612', {
        title: 'Low-Key Elegance',
        caption: 'Quiet reflection beneath rich gold borders.',
        aspectRatio: '4/5',
      }),
      studioPlate('ps-07', 'dsc-1989', {
        title: 'Beside the Veranda',
        caption: 'Full-length study in carved bridal lehenga.',
        aspectRatio: '4/5',
      }),
    ],
  },
  {
    id: 'album-sandstone-noir',
    slug: 'sandstone-and-studio-noir',
    title: 'Sandstone & Studio Noir',
    category: 'Pre-Weddings',
    featured: false,
    coupleNames: null,
    weddingDate: null,
    location: null,
    layoutRole: 'portrait',
    coverImage: {
      thumbnailSrc: publicAsset('/studio-media/thumb/cps-2432.webp'),
      fullSrc: publicAsset('/studio-media/full/cps-2432.webp'),
      fallbackSrc: publicAsset('/placeholders/prewedding-architectural.svg'),
      alt: 'Pre-wedding heritage sandstone gateway portrait in teal attire',
      aspectRatio: '4/5',
    },
    description:
      'Outdoor sandstone courtyards paired with high-contrast monochrome and vintage studio portrait sessions.',
    filmId: 'film-prewedding-01',
    isPlaceholder: false,
    photos: [
      studioPlate('sn-01', 'cps-2432', {
        title: 'Sandstone Gateway',
        caption: 'Architectural scale framing teal handloom silk in late daylight.',
        aspectRatio: '4/5',
      }),
      studioPlate('sn-02', 'cps-2422', {
        title: 'Botanical Calm',
        caption: 'Quiet pause surrounded by evening garden foliage.',
        aspectRatio: '4/5',
      }),
      studioPlate('sn-03', '9i1a1093-3', {
        title: 'Silver Screen Noir',
        caption: 'Crisp studio monochrome inspired by classic cinema portraits.',
        aspectRatio: '4/5',
      }),
      studioPlate('sn-04', '9i1a1098-1', {
        title: 'Pearls & Crimson',
        caption: 'Sculpted studio gradient with vintage poise and satin gloves.',
        aspectRatio: '4/5',
      }),
      studioPlate('sn-05', '9i1a1197', {
        title: 'Editorial Shadow',
        caption: 'Dramatic brimmed silhouette and layered pearl textures.',
        aspectRatio: '4/5',
      }),
    ],
  },
  {
    id: 'album-courtyard-engagements',
    slug: 'courtyard-ceremony-portraits',
    title: 'Courtyard & Ring Portraits',
    category: 'Engagements',
    featured: false,
    coupleNames: null,
    weddingDate: null,
    location: null,
    layoutRole: 'pair-left',
    coverImage: {
      thumbnailSrc: publicAsset('/studio-media/thumb/cps-2422.webp'),
      fullSrc: publicAsset('/studio-media/full/cps-2422.webp'),
      fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
      alt: 'Outdoor engagement portrait in embroidered teal saree',
      aspectRatio: '4/5',
    },
    description:
      'Measured outdoor and indoor portraits celebrating formal engagement attire, silk drapes, and warm gatherings.',
    filmId: null,
    isPlaceholder: false,
    photos: [
      studioPlate('ce-01', 'cps-2422', {
        title: 'Garden Promenade',
        caption: 'Open-air portrait amid manicured hedges before sunset.',
        aspectRatio: '4/5',
      }),
      studioPlate('ce-02', 'cps-2432', {
        title: 'Before the Pavilion',
        caption: 'Full-length frame anchored by sandstone arches.',
        aspectRatio: '4/5',
      }),
      studioPlate('ce-03', 'dsc-2024', {
        title: 'Warm Greeting',
        caption: 'Candids framed at the threshold of evening festivities.',
        aspectRatio: '4/5',
      }),
      studioPlate('ce-04', 'dsc-2059', {
        title: 'Hand & Heirloom',
        caption: 'Rings, bangles, and radiant natural smiles.',
        aspectRatio: '4/5',
      }),
      studioPlate('ce-05', '02', {
        title: 'Ivory Embroidery',
        caption: 'Subtle chikankari detailing framed beneath sheer white drape.',
        aspectRatio: '4/5',
      }),
    ],
  },
  {
    id: 'album-groom-morning',
    slug: 'ivory-sherwani-morning-calm',
    title: 'Ivory Sherwani — Morning Calm',
    category: 'Groom Portraits',
    featured: false,
    coupleNames: null,
    weddingDate: null,
    location: null,
    layoutRole: 'pair-right',
    coverImage: {
      thumbnailSrc: publicAsset('/studio-media/thumb/02.webp'),
      fullSrc: publicAsset('/studio-media/full/02.webp'),
      fallbackSrc: publicAsset('/placeholders/studio-craft.svg'),
      alt: 'Groom portrait in embroidered ivory sherwani beneath billowing white veil',
      aspectRatio: '4/5',
    },
    description:
      'Quiet getting-ready frames honoring tailored ivory sherwanis, pearl malas, and the calm hours prior to the baraat.',
    filmId: null,
    isPlaceholder: false,
    photos: [
      studioPlate('gm-01', '02', {
        title: 'Sherwani & Sheer Drape',
        caption: 'Editorial portrait in tailored white textures and layered mala.',
        aspectRatio: '4/5',
      }),
      studioPlate('gm-02', '01', {
        title: 'Before Dressing',
        caption: 'Inspecting embroidered cuffs and heirloom pearls outdoors.',
        aspectRatio: '4/5',
      }),
      studioPlate('gm-03', '5d3a1620', {
        title: 'Shared Tradition',
        caption: 'Matching heirloom craft worn across the celebration.',
        aspectRatio: '3/2',
      }),
      studioPlate('gm-04', 'dsc-2086', {
        title: 'Calm Anticipation',
        caption: 'Quiet stillness right before the wedding procession gathers.',
        aspectRatio: '3/2',
      }),
      studioPlate('gm-05', 'cps-2432', {
        title: 'Palace Courtyard',
        caption: 'Timeless sandstone backdrop in soft late-afternoon sun.',
        aspectRatio: '4/5',
      }),
    ],
  },
  {
    id: 'album-family-light',
    slug: 'childhood-and-family-light',
    title: 'Childhood & Family Light',
    category: 'Baby & Family',
    featured: false,
    coupleNames: null,
    weddingDate: null,
    location: null,
    layoutRole: 'wide',
    coverImage: {
      thumbnailSrc: publicAsset('/studio-media/thumb/5d3a0023.webp'),
      fullSrc: publicAsset('/studio-media/full/5d3a0023.webp'),
      fallbackSrc: publicAsset('/placeholders/studio-craft.svg'),
      alt: 'Young boy portrait standing beside vintage toy car under golden light',
      aspectRatio: '4/5',
    },
    description:
      'Childhood milestone portraits and warm family celebrations preserved with gentle natural light.',
    filmId: null,
    isPlaceholder: false,
    photos: [
      studioPlate('cf-01', '5d3a0023', {
        title: 'Golden Twilight Drive',
        caption: 'Young gentleman in suspenders beside a classic miniature roadster.',
        aspectRatio: '4/5',
      }),
      studioPlate('cf-02', '01', {
        title: 'Groom Preparation',
        caption: 'Unforced morning portraits shared beside family.',
        aspectRatio: '4/5',
      }),
      studioPlate('cf-03', 'cps-2422', {
        title: 'Garden Walk',
        caption: 'Peaceful evening moments before family blessings begin.',
        aspectRatio: '4/5',
      }),
      studioPlate('cf-04', 'dsc-2058', {
        title: 'Laughter & Warmth',
        caption: 'Authentic joy shared between sisters and elders.',
        aspectRatio: '4/5',
      }),
      studioPlate('cf-05', 'dsc-2066', {
        title: 'Blessings Close By',
        caption: 'Generational keepsakes kept intimate and timeless.',
        aspectRatio: '4/5',
      }),
    ],
  },
];

export const FEATURED_STORIES_PLACEHOLDERS = [
  {
    id: 'story-01',
    title: 'Crimson Veil & Sanctuary',
    category: 'Weddings',
    subtitle: 'Chapter I · Weddings',
    aspectRatio: '3/2',
    src: publicAsset('/studio-media/thumb/5d3a1630.webp'),
    fullSrc: publicAsset('/studio-media/full/5d3a1630.webp'),
    fallbackSrc: publicAsset('/placeholders/hero-ceremony.svg'),
    alt: 'Indian bride beneath crimson embroidered veil — Chitrakala Production',
    caption:
      'Quiet radiance beneath hand-embroidered crimson silk before stepping into the ceremony.',
    isPlaceholder: false,
  },
  {
    id: 'story-02',
    title: 'Laughter Beneath the Veil',
    category: 'Bridal Portraits',
    subtitle: 'Chapter II · Bridal',
    aspectRatio: '4/5',
    src: publicAsset('/studio-media/thumb/dsc-2058.webp'),
    fullSrc: publicAsset('/studio-media/full/dsc-2058.webp'),
    fallbackSrc: publicAsset('/placeholders/editorial-bridal.svg'),
    alt: 'Smiling Indian bride portrait under crimson dupatta — Chitrakala Production',
    caption:
      'Natural warmth and unscripted smiles in the bridal suite.',
    isPlaceholder: false,
  },
  {
    id: 'story-03',
    title: 'Ivory Sherwani — Morning Calm',
    category: 'Groom Portraits',
    subtitle: 'Chapter III · Groom',
    aspectRatio: '4/5',
    src: publicAsset('/studio-media/thumb/02.webp'),
    fullSrc: publicAsset('/studio-media/full/02.webp'),
    fallbackSrc: publicAsset('/placeholders/studio-craft.svg'),
    alt: 'Groom portrait in white embroidered sherwani — Chitrakala Production',
    caption:
      'Tailored white chikankari, layered pearls, and calm composure prior to the baraat.',
    isPlaceholder: false,
  },
  {
    id: 'story-04',
    title: 'Adorned in Stillness',
    category: 'Weddings',
    subtitle: 'Chapter IV · Rituals',
    aspectRatio: '3/2',
    src: publicAsset('/studio-media/thumb/dsc-2086.webp'),
    fullSrc: publicAsset('/studio-media/full/dsc-2086.webp'),
    fallbackSrc: publicAsset('/placeholders/prewedding-architectural.svg'),
    alt: 'Close-up bridal matha-patti portrait — Chitrakala Production',
    caption:
      'A brief pause with closed eyes and heirloom ornaments before vows begin.',
    isPlaceholder: false,
  },
];

export const VERIFIED_TESTIMONIALS = [];
