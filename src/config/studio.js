const BASE_PATH = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
const CANONICAL_FALLBACK_URL =
  'https://chhichholiyadigitalindustries.github.io/ChitrakalaProduction';
const ENV_SITE_URL = import.meta.env?.VITE_SITE_URL || '';
const RESOLVED_SITE_URL =
  import.meta.env?.PROD && /(localhost|127\.0\.0\.1)/i.test(ENV_SITE_URL)
    ? CANONICAL_FALLBACK_URL
    : ENV_SITE_URL || CANONICAL_FALLBACK_URL;

export const STUDIO_INFO = {
  name: 'CHITRAKALA PRODUCTION',
  displayName: 'Chitrakala Production',
  shortName: 'Chitrakala',
  tagline: 'We capture what words cannot express.',
  category: 'Wedding Photographer',
  extendedCategory: 'Wedding Photography & Film Production',
  siteUrl: RESOLVED_SITE_URL,
  location: {
    street: 'Paras Wali Gali',
    city: 'Charkhi Dadri',
    state: 'Haryana',
    postalCode: '127306',
    country: 'IN',
    countryName: 'India',
    fullAddress: 'Paras Wali Gali, Charkhi Dadri, Haryana 127306',
  },
  serviceAreas: [
    'Charkhi Dadri',
    'Bhiwani',
    'Rohtak',
    'Jhajjar',
    'Hisar',
    'Jind',
    'Mahendragarh',
    'Rewari',
    'Gurugram',
    'Faridabad',
    'Sonipat',
    'Panipat',
    'Karnal',
    'Ambala',
    'Haryana',
    'Delhi NCR',
  ],
  brandLogoUrl: `${BASE_PATH}/favicon.svg`,
  contact: {
    phoneDisplay: '+91 9812362098',
    phoneE164: '+919812362098',
    phoneHref: 'tel:+919812362098',
    whatsappHref:
      'https://wa.me/919812362098?text=Hello%20Chitrakala%20Production%2C%20we%20would%20like%20to%20share%20our%20wedding%20dates%20and%20enquire%20about%20coverage.',
    instagram:
      'https://www.instagram.com/chitrakala__production?utm_source=ig_web_button_share_sheet&jplx=ZDNlZDc0MzIxNw==',
    googleMapsHref:
      'https://www.google.com/maps/search/?api=1&query=Chitrakala+Production+Paras+Wali+Gali+Charkhi+Dadri+Haryana+127306',
    referenceWebsite: 'https://chitrakala-production.grexa.site/',
  },
  socialPreviewImage: `${BASE_PATH}/studio-media/full/5d3a1630.webp`,
  services: [
    {
      id: 'wedding-photography',
      title: 'Wedding Photography',
      discipline: 'Candid & Documentary',
      summary:
        'Unobtrusive multi-day wedding photography shaped around quiet emotion, ceremony cadence, and family warmth.',
    },
    {
      id: 'pre-wedding-photography',
      title: 'Pre-Wedding Photography',
      discipline: 'Natural Light',
      summary:
        'Unhurried pre-wedding photography framed in open courtyards and evening light before celebrations begin.',
    },
    {
      id: 'bridal-groom-portraits',
      title: 'Bridal & Groom Portraits',
      discipline: 'Bridal Photography',
      summary:
        'Quiet bridal photography and groom portraits honoring handwoven textiles, heirloom gold, and calm anticipation.',
    },
    {
      id: 'engagement-ring-ceremony',
      title: 'Engagement / Ring Ceremony',
      discipline: 'Celebrations',
      summary:
        'Measured documentation of ring exchanges, elders’ blessings, and evening gatherings.',
    },
    {
      id: 'baby-family-photography',
      title: 'Baby & Family Photography',
      discipline: 'Generational',
      summary:
        'Natural portraits keeping early childhood milestones and multi-generational family bonds close.',
    },
    {
      id: 'post-wedding-photography',
      title: 'Post-Wedding Photography',
      discipline: 'Editorial',
      summary:
        'Relaxed portrait sessions after the vows, once the pace of the festivities has softened.',
    },
    {
      id: 'cinematic-wedding-films',
      title: 'Cinematic Wedding Films',
      discipline: 'Cinema & Sound',
      summary:
        'Cinematic wedding films built around live ceremony voices, ambient sound, and unhurried editing rhythm.',
    },
    {
      id: 'traditional-photography-videography',
      title: 'Traditional Photography & Videography',
      discipline: 'Wedding Videography',
      summary:
        'Complete, structured wedding videography and still coverage ensuring every ritual is faithfully recorded.',
    },
    {
      id: 'aerial-photography',
      title: 'Aerial Photography',
      discipline: 'Perspective',
      summary:
        'Elevated frames showing venue scale, processions, and open-air twilight gatherings.',
    },
  ],
};
