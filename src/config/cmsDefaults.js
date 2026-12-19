import {
  ABOUT_EDITORIAL_GALLERY,
  HERO_PLACEHOLDER,
  HOME_INTRO_DIPTYCH,
  HOME_STUDIO_PHOTO,
  PHILOSOPHY_EMOTION_PHOTO,
  STUDIO_CRAFT_PLACEHOLDER,
} from '../data/placeholderMedia.js';
import { publicAsset } from './seo.js';
import { STUDIO_INFO } from './studio.js';

export const DEFAULT_BRANDING = {
  brandTitle: 'CHITRAKALA',
  brandSub: 'PRODUCTION',
  displayName: STUDIO_INFO.displayName,
  tagline: STUDIO_INFO.tagline,
  logoUrl: '',
  faviconUrl: '',
  footerDescription:
    'Wedding photography and cinematography from Charkhi Dadri, Haryana — shaped around honest feeling, detail, and quiet grace.',
  copyrightText: '',
};

export const DEFAULT_ANNOUNCEMENT = {
  enabled: false,
  text: '',
  ctaLabel: '',
  ctaHref: '/contact',
};

export const DEFAULT_LAYOUT_SETTINGS = {
  showHeader: true,
  showHeaderCta: true,
  headerCtaLabel: 'Enquire Now',
  showFooter: true,
  showFooterOfferings: true,
};

export const DEFAULT_ANIMATION_SETTINGS = {
  enabled: true,
  intensity: 'balanced', // 'subtle' | 'balanced' | 'cinematic'
  parallaxEnabled: true,
  speed: 'normal', // 'slow' | 'normal' | 'crisp'
};

export const DEFAULT_SEO_SETTINGS = {
  ogImageUrl: STUDIO_INFO.socialPreviewImage,
  pages: {
    home: {
      title: 'Wedding Photographer in Charkhi Dadri',
      description: `${STUDIO_INFO.displayName} is a candid wedding photographer and cinematic wedding films studio in Charkhi Dadri, Haryana, serving Bhiwani, Rohtak, Hisar, Jhajjar, and Delhi NCR.`,
    },
    about: {
      title: 'The Studio — Wedding Photography in Haryana',
      description: `Learn about ${STUDIO_INFO.displayName}, a wedding photography studio in Charkhi Dadri offering candid photography, bridal photography, pre-wedding photography, and wedding videography across Haryana and Delhi NCR.`,
    },
    director: {
      title: 'Meet the Photographer — Sanjay | Director Profile',
      description:
        'Meet Sanjay, founder and lead photographer of Chitrakala Production in Charkhi Dadri, Haryana. Trained at AAFT with Best Student honours in Still Photography.',
    },
    portfolio: {
      title: 'Weddings & Bridal Photography Portfolio',
      description:
        'Explore wedding photography, pre-wedding photography, engagement, bridal photography, groom portraits, and family galleries by Chitrakala Production in Charkhi Dadri, Haryana.',
    },
    films: {
      title: 'Cinematic Wedding Films & Videography',
      description:
        'Watch cinematic wedding films, wedding highlights, pre-wedding films, and wedding videography previews by Chitrakala Production in Charkhi Dadri, Haryana.',
    },
    blog: {
      title: 'Stories, Ideas & Inspiration — Photography Blog',
      description:
        'Explore photography insights, creative inspiration, wedding stories and helpful guides from Chitrakala Production in Charkhi Dadri, Haryana.',
    },
    contact: {
      title: 'Contact & Booking — Wedding Photographer in Charkhi Dadri',
      description:
        'Contact Chitrakala Production at Paras Wali Gali, Charkhi Dadri, Haryana 127306 or call +91 9812362098 for wedding photography and cinematography across Bhiwani, Rohtak, Hisar, Jhajjar, and Delhi NCR.',
    },
  },
};

export const DEFAULT_CONTACT_CMS = {
  phone: STUDIO_INFO.contact.phoneDisplay,
  whatsappNumber: '919812362098',
  email: '',
  address: STUDIO_INFO.location.fullAddress,
  city: STUDIO_INFO.location.city,
  state: STUDIO_INFO.location.state,
  mapsUrl: STUDIO_INFO.contact.googleMapsHref,
  openingHours: '',
  instagram: STUDIO_INFO.contact.instagram,
  youtube: '',
  facebook: '',
  referenceWebsite: STUDIO_INFO.contact.referenceWebsite,
  serviceAreas: STUDIO_INFO.serviceAreas.join(' · '),
  heroEyebrow: 'Chapter IV · Contact',
  heroTitle: 'Begin with a quiet',
  heroItalic: 'conversation.',
  heroDescription:
    'Available for celebrations across Charkhi Dadri, Bhiwani, Rohtak, Hisar, Jhajjar, Haryana, and Delhi NCR. Write to us below, call directly, or visit our wedding photography studio.',
  formHeading: 'Share your celebration details',
};

export const DEFAULT_HOME_SECTIONS = [
  {
    sectionKey: 'hero',
    sectionLabel: 'Hero Introduction',
    visible: true,
    order: 0,
    content: {
      eyebrow: STUDIO_INFO.name,
      titleLine1: 'We capture what words',
      titleItalic: 'cannot express.',
      tagline: `${STUDIO_INFO.extendedCategory} · ${STUDIO_INFO.location.city}, ${STUDIO_INFO.location.state}`,
      lead: 'Weddings photographed and filmed with patience, natural light, and respect for every family ritual.',
      primaryCtaLabel: 'Explore Our Work',
      primaryCtaLink: '/portfolio',
      secondaryCtaLabel: 'Watch Films',
      secondaryCtaLink: '/films',
      imageUrl: HERO_PLACEHOLDER.src,
      imageAlt: HERO_PLACEHOLDER.alt,
    },
  },
  {
    sectionKey: 'intro_diptych',
    sectionLabel: 'I · Visual Introduction Diptych',
    visible: true,
    order: 1,
    content: {
      eyebrow: 'I · The Quiet Before',
      title: 'Before the courtyard',
      italicWord: 'fills.',
      lead: 'A wedding reveals itself in the pauses between celebrations — hands fastening heirloom bangles, whispered blessings at dawn, warm light settling across fresh garlands.',
      body: 'We work as quiet observers beside your family, letting moments unfold naturally rather than forcing them into poses.',
      ctaLabel: 'View All Stories →',
      ctaLink: '/portfolio',
      image1Url: HOME_INTRO_DIPTYCH[0].src,
      image1Title: HOME_INTRO_DIPTYCH[0].title,
      image1Meta: HOME_INTRO_DIPTYCH[0].meta,
      image2Url: HOME_INTRO_DIPTYCH[1].src,
      image2Title: HOME_INTRO_DIPTYCH[1].title,
      image2Meta: HOME_INTRO_DIPTYCH[1].meta,
    },
  },
  {
    sectionKey: 'featured_portfolio',
    sectionLabel: 'II · Featured Wedding & Curated Plates',
    visible: true,
    order: 2,
    content: {
      eyebrow: 'II · Selected Wedding Portfolio',
      title: 'Featured story &',
      italicWord: 'curated plates',
      ctaLabel: 'View All Stories →',
      ctaLink: '/portfolio',
    },
  },
  {
    sectionKey: 'philosophy',
    sectionLabel: 'III · Photography Philosophy',
    visible: true,
    order: 3,
    content: {
      eyebrow: 'III · Human Presence',
      quote:
        '“The glance across the mandap, a father’s quiet pride, laughter shared between sisters — those are the frames a family keeps.”',
      note1Title: 'Honest Color & Light',
      note1Body:
        'Every photograph is toned gently so natural skin, woven silk, and evening candlelight remain faithful to the day.',
      note2Title: 'Unforced Rhythm',
      note2Body:
        'Calm direction during portraits, and quiet stillness while sacred rituals unfold.',
      imageUrl: PHILOSOPHY_EMOTION_PHOTO.src,
      imageTitle: PHILOSOPHY_EMOTION_PHOTO.title,
      imageMeta: PHILOSOPHY_EMOTION_PHOTO.meta,
    },
  },
  {
    sectionKey: 'featured_film',
    sectionLabel: 'IV · Featured Cinematic Film',
    visible: true,
    order: 4,
    content: {
      eyebrow: 'IV · Motion & Sound',
      title: 'Featured cinematic',
      italicWord: 'film',
      description:
        'Built around spoken vows, room acoustics, and unhurried pacing. Watch our screening preview below.',
      ctaLabel: 'All Films & Teasers →',
      ctaLink: '/films',
    },
  },
  {
    sectionKey: 'studio_services',
    sectionLabel: 'V · Studio & Services',
    visible: true,
    order: 5,
    content: {
      eyebrow: 'V · The Studio',
      title: 'Chitrakala Production,',
      italicWord: `${STUDIO_INFO.location.city}.`,
      lead: `Based at ${STUDIO_INFO.location.fullAddress}, our wedding photography studio serves families across Charkhi Dadri, Bhiwani, Rohtak, Hisar, Jhajjar, Haryana, and Delhi NCR.`,
      body: 'Still photographers and filmmakers work from a shared visual sensibility so your album and film feel part of the same story.',
      ctaLabel: 'Read About The Studio',
      ctaLink: '/about',
      imageUrl: HOME_STUDIO_PHOTO.src,
      imageTitle: HOME_STUDIO_PHOTO.title,
      imageMeta: HOME_STUDIO_PHOTO.meta,
    },
  },
  {
    sectionKey: 'booking_cta',
    sectionLabel: 'VI · Booking Invitation CTA',
    visible: true,
    order: 6,
    content: {
      eyebrow: 'VI · Reservations',
      title: 'Tell us about your',
      italicWord: 'celebration.',
      lead: `We welcome conversations in person in ${STUDIO_INFO.location.city}, by telephone, or on WhatsApp to talk through your wedding dates.`,
      primaryCtaLabel: 'Begin a Conversation',
      primaryCtaLink: '/contact',
      showWhatsapp: true,
      showPhone: true,
    },
  },
];

export const DEFAULT_ABOUT_SECTIONS = [
  {
    sectionKey: 'about_hero',
    sectionLabel: 'Page Banner',
    visible: true,
    order: 0,
    content: {
      eyebrow: 'Chapter I · The Studio',
      title: 'Seeing with',
      italicWord: 'quiet attention.',
      description: `${STUDIO_INFO.displayName} is an independent wedding photography and cinema house in ${STUDIO_INFO.location.city}, ${STUDIO_INFO.location.state}, guided by one conviction: “${STUDIO_INFO.tagline}”`,
    },
  },
  {
    sectionKey: 'about_vision',
    sectionLabel: 'Studio Vision & Story',
    visible: true,
    order: 1,
    content: {
      eyebrow: 'Artistic Vision',
      title: 'Photographs made to grow quieter and richer with age.',
      body1:
        'An Indian wedding gathers decades of family history into a few bright days. Instead of chasing passing trends or heavy visual effects, we focus on clear light, faithful color, and human presence.',
      body2: `From Paras Wali Gali in ${STUDIO_INFO.location.city}, our team documents intimate ceremonies, multi-day weddings, portraits, and family milestones with the same care and discipline.`,
      primaryCtaLabel: 'Explore Weddings',
      primaryCtaLink: '/portfolio',
      secondaryCtaLabel: 'Watch Films',
      secondaryCtaLink: '/films',
      imageUrl: STUDIO_CRAFT_PLACEHOLDER.src,
      imageTitle: 'Textiles, Light & Stillness',
      imageMeta: 'Studio Study',
    },
  },
  {
    sectionKey: 'about_storytelling',
    sectionLabel: 'Philosophy & Studio Portraits',
    visible: true,
    order: 2,
    content: {
      eyebrow: 'Craft & Storytelling',
      title: 'How each chapter is',
      italicWord: 'shaped',
      pillar1Number: '01',
      pillar1Title: 'Observational Eye',
      pillar1Description:
        'We let rituals, laughter, and quiet family gestures unfold at their own pace without interrupting the ceremony.',
      pillar2Number: '02',
      pillar2Title: 'Composed Portraiture',
      pillar2Description:
        'When we step aside for portraits, we look for clean geometry, natural daylight, and effortless stillness.',
      pillar3Number: '03',
      pillar3Title: 'Sound & Cinema',
      pillar3Description:
        'Our films are shaped around real vows, ambient music, and natural pauses rather than rushed montages.',
      gallery1Url: ABOUT_EDITORIAL_GALLERY[0].src,
      gallery1Title: ABOUT_EDITORIAL_GALLERY[0].title,
      gallery1Meta: ABOUT_EDITORIAL_GALLERY[0].meta,
      gallery2Url: ABOUT_EDITORIAL_GALLERY[1].src,
      gallery2Title: ABOUT_EDITORIAL_GALLERY[1].title,
      gallery2Meta: ABOUT_EDITORIAL_GALLERY[1].meta,
    },
  },
  {
    sectionKey: 'about_disciplines',
    sectionLabel: 'Studio Services & Location Block',
    visible: true,
    order: 3,
    content: {
      eyebrow: 'Photography & Cinema',
      title: 'Nine ways we document',
      italicWord: 'your days',
      description:
        'Still photography, traditional family coverage, cinema, and aerial perspectives coordinated seamlessly.',
      showContactBlock: true,
      contactEyebrow: 'Atelier Address',
      contactTitle: `Visit ${STUDIO_INFO.displayName} in ${STUDIO_INFO.location.city}`,
      contactCtaLabel: 'Book a Studio Visit',
      contactCtaLink: '/contact',
    },
  },
];

export const DEFAULT_DIRECTOR_SECTIONS = [
  {
    sectionKey: 'director_intro',
    sectionLabel: 'Director Portrait & Biography',
    visible: true,
    order: 0,
    content: {
      eyebrow: 'Studio Director',
      title: 'Meet the',
      italicWord: 'Photographer',
      subtitle: 'The Vision Behind Chitrakala Production',
      directorName: 'Sanjay',
      directorRole: 'Founder & Lead Photographer · Chitrakala Production',
      portraitUrl: publicAsset('/studio-media/thumb/sanjay-director.webp'),
      portraitAlt: 'Sanjay, Photographer and Director at Chitrakala Production',
      bio1: "Hi, I'm Sanjay, a passionate photographer with a Bachelor's degree and over three years of hands-on experience behind the lens.",
      bio2: 'My journey in photography began with a deep interest in visual storytelling. Over time, I have developed a keen eye for detail, composition and lighting.',
      bio3: 'Whether capturing portraits, events or meaningful moments, I believe every photograph has the power to evoke emotions and tell a story.',
      bio4: 'My photography approach blends creativity with technical precision. I pay close attention to light, atmosphere, mood and composition to bring out the natural beauty of every frame.',
      bio5: 'For me, photography is more than just taking pictures. It is about creating meaningful visual stories and making every shoot a memorable experience.',
    },
  },
  {
    sectionKey: 'director_education',
    sectionLabel: 'Photography Education & Diploma',
    visible: true,
    order: 1,
    content: {
      eyebrow: 'Education & Qualifications',
      title: 'Formal study in',
      italicWord: 'still photography.',
      institution: 'Asian Academy of Film & Television (AAFT)',
      qualification: 'Post Graduate Diploma Programme in Photography',
      duration: 'March 2024 – March 2025',
      note: 'Completed one-year intensive Post Graduate Diploma Programme training in photographic craft, studio lighting, portraiture, and visual storytelling.',
      certificateUrl: publicAsset('/studio-media/thumb/sanjay-aaft-diploma.webp'),
      certificateTitle: 'AAFT Post Graduate Diploma Programme in Photography',
      certificateMeta: 'Issued to Sanjay · Mar. 2024 – Mar. 2025',
      certificateCaption:
        'Original Post Graduate Diploma certificate awarded by Asian Academy of Film & Television (AAFT), Noida.',
    },
  },
  {
    sectionKey: 'director_achievement',
    sectionLabel: 'Recognition & Achievement',
    visible: true,
    order: 2,
    content: {
      eyebrow: 'Recognition & Achievement',
      title: 'Honoured for creative',
      italicWord: 'discipline.',
      achievement: 'Best Student – PG Diploma in Still Photography',
      institution: 'Asian Academy of Film & Television (AAFT)',
      session: '120th Batch (2024–25)',
      date: '10 March 2025',
      signatory: 'Yogesh Mishra · Dean, AAFT',
      note: 'Awarded Best Student in the PG Diploma in Still Photography course in recognition of creative approach and professional commitment.',
      certificateUrl: publicAsset('/studio-media/thumb/sanjay-aaft-award.webp'),
      certificateTitle: "AAFT Dean's Appreciation Letter — Best Student",
      certificateMeta: 'Issued to Sanjay · 120th Batch · 10 March 2025',
      certificateCaption:
        'Official appreciation and award letter signed by Yogesh Mishra, Dean, Asian Academy of Film & Television (Ref: AAFT/Dean/23/Mar2025).',
    },
  },
  {
    sectionKey: 'director_certificates',
    sectionLabel: 'Verified Certificate Gallery',
    visible: true,
    order: 3,
    content: {
      eyebrow: 'Original Credentials',
      title: 'Verified Certificate',
      italicWord: 'Gallery',
      description:
        'Original qualification and award documents issued to Sanjay at Asian Academy of Film & Television (AAFT). Select any plate to inspect in full resolution.',
    },
  },
];

export const DEFAULT_PORTFOLIO_HERO = {
  eyebrow: 'Chapter II · Weddings',
  title: 'Editorial',
  italicWord: 'monographs.',
  description:
    'Each story opens as a complete visual chapter. Filter by category below, step into an album for its full sequence, or inspect plates full-screen.',
};

export const DEFAULT_FILMS_HERO = {
  eyebrow: 'Chapter III · Films',
  title: 'Stories told in',
  italicWord: 'sound & pace.',
  description:
    'Select a film discipline below to watch our screening room reels. Videos stream only when opened, with keyboard play/pause and fullscreen support.',
};

export function normalizeWhatsappHref(rawNumberOrPhone) {
  const digits = String(rawNumberOrPhone || '919812362098').replace(/\D/g, '');
  const fullDigits = digits.length === 10 ? `91${digits}` : digits || '919812362098';
  return `https://wa.me/${fullDigits}?text=Hello%20Chitrakala%20Production%2C%20we%20would%20like%20to%20share%20our%20wedding%20dates%20and%20enquire%20about%20coverage.`;
}

export function normalizeTelHref(rawPhone) {
  const clean = String(rawPhone || '+919812362098').replace(/[^+\d]/g, '');
  return `tel:${clean || '+919812362098'}`;
}
