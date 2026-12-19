/**
 * Verified SEO content definitions for Chitrakala Production's
 * 11 individual photography service pages and Haryana-wide location guides.
 *
 * Strictly uses verified business facts only:
 * - Studio Base: Paras Wali Gali, Charkhi Dadri, Haryana 127306
 * - Phone / WhatsApp: +91 9812362098
 * - Director: Sanjay (AAFT PG Diploma in Photography, 120th Batch Best Student)
 * - No fabricated branch offices, ratings, awards, or unverified opening hours.
 */

export const HARYANA_CORE_CITIES = [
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
  'Delhi NCR',
];

export const HARYANA_REGIONAL_CORRIDORS = [
  {
    id: 'dadri-home-base',
    region: 'Home Studio & Immediate Belt',
    towns: ['Charkhi Dadri', 'Bhiwani', 'Jhajjar'],
    distanceNote: 'Same-day local studio & ~30–60 min highway reach',
    summary:
      'In-person planning at our Paras Wali Gali studio in Charkhi Dadri, plus direct morning arrival across Bhiwani and Jhajjar tehsils without multi-day transit overhead.',
    dedicatedSlugs: [
      { label: 'Charkhi Dadri Guide', to: '/photography-in-charkhi-dadri' },
      { label: 'Bhiwani Coverage', to: '/photography-in-bhiwani' },
      { label: 'Jhajjar Coverage', to: '/photography-in-jhajjar' },
    ],
  },
  {
    id: 'central-haryana-belt',
    region: 'Central & Western Haryana',
    towns: ['Rohtak', 'Hisar', 'Jind'],
    distanceNote: 'Direct corridor coverage for weddings, banquets & family events',
    summary:
      'Full photography and cinema crew coverage for multi-day weddings, university portraits, banquet receptions, and family celebrations across Rohtak, Hisar, and Jind.',
    dedicatedSlugs: [{ label: 'Rohtak Coverage', to: '/photography-in-rohtak' }],
  },
  {
    id: 'ahirwal-belt',
    region: 'Southern Haryana (Ahirwal Belt)',
    towns: ['Mahendragarh', 'Rewari'],
    distanceNote: 'Easy highway access south from Charkhi Dadri',
    summary:
      'Multi-day wedding photography, ring ceremony coverage, bridal portraits, and traditional videography for families across Mahendragarh, Narnaul, and Rewari.',
    dedicatedSlugs: [],
  },
  {
    id: 'ncr-gt-belt',
    region: 'NCR & GT Road Haryana Belt',
    towns: ['Gurugram', 'Faridabad', 'Sonipat', 'Panipat', 'Karnal', 'Ambala'],
    distanceNote: 'Scheduled destination & commercial assignments across Haryana',
    summary:
      'Pre-booked wedding coverage, corporate events, fashion shoots, product photography, and food shoots across Gurugram, Faridabad, Sonipat, Panipat, Karnal, and Ambala.',
    dedicatedSlugs: [],
  },
];

export const SERVICES_SEO = [
  {
    slug: 'wedding-photography',
    portfolioCategory: 'Wedding Photography',
    blogCategory: 'Wedding Photography',
    title: 'Wedding Photography',
    seoTitle: 'Wedding Photography in Charkhi Dadri & Haryana',
    metaDescription:
      'Candid and traditional wedding photography in Charkhi Dadri, Bhiwani, Rohtak, and Haryana. Multi-day wedding coverage and portraits by Chitrakala Production.',
    keywords:
      'Wedding Photographer in Haryana, Wedding Photography in Haryana, Wedding Photographer in Charkhi Dadri, Candid Wedding Photographer Haryana',
    eyebrow: 'Service 01 · Weddings',
    h1: 'Wedding Photography Across Charkhi Dadri & Haryana',
    lead: 'Measured documentary storytelling that stays calm through bustling morning haldi courtyards, phera ceremonies, and late-night vidaai goodbyes.',
    coverImage: '/studio-media/full/5d3a1630.webp',
    coverAlt:
      'Indian bride in embroidered red dupatta veiled in natural light — wedding photography in Charkhi Dadri',
    sections: [
      {
        heading: 'Candid Ceremonies & Multi-Day Family Storytelling',
        paragraphs: [
          'Haryanvi and North Indian weddings unfold across several intimate chapters — lagan, haldi, mehndi, baarat, jaimala, pheras, and vidaai. Rather than staging stiff checklists, Sanjay and the Chitrakala Production crew read family rhythms quietly so elders, siblings, and couples remain comfortable in front of the lens.',
          'Operating from Paras Wali Gali in Charkhi Dadri, we cover both neighborhood courtyard weddings and full-scale banquet celebrations across Bhiwani, Rohtak, Jhajjar, Hisar, Gurugram, and Delhi NCR.',
        ],
      },
      {
        heading: 'Balanced Lighting for Heritage Venues & Night Mandaps',
        paragraphs: [
          'Daylight bridal quarters and warm mandap firelight require different technical sensitivity than flooded marquee LEDs. We photograph with controlled directional lighting and natural skin tones so zardozi textiles, mehndi hues, and genuine expressions stay faithful years later.',
          'Every wedding booking can pair candid still photography with traditional videography, drone aerials, or a live-sound cinematic wedding film.',
        ],
      },
    ],
    highlights: [
      'Pre-wedding consultation in Charkhi Dadri or over phone/WhatsApp',
      'Balanced candid photography + formal family group portraits',
      'Dedicated bridal & groom getting-ready portrait sessions',
      'Private digital gallery delivery with carefully color-graded plates',
    ],
    relatedSlugs: [
      'pre-wedding-photography',
      'ring-ceremony-photography',
      'portrait-photography',
    ],
  },
  {
    slug: 'pre-wedding-photography',
    portfolioCategory: 'Pre-Wedding',
    blogCategory: 'Pre-Wedding Photography',
    title: 'Pre-Wedding Photography',
    seoTitle: 'Pre-Wedding Photography in Haryana & Charkhi Dadri',
    metaDescription:
      'Natural-light pre-wedding photography in Charkhi Dadri, Haryana, and Delhi NCR. Relaxed editorial couple portraits shaped around scenery and calm pacing.',
    keywords:
      'Pre Wedding Photography, Pre Wedding Photographer in Charkhi Dadri, Pre Wedding Photography Haryana',
    eyebrow: 'Service 02 · Pre-Wedding',
    h1: 'Pre-Wedding Photography Guided by Light & Ease',
    lead: 'Unhurried couple sessions designed to help you feel completely comfortable in front of the camera long before wedding week arrives.',
    coverImage: '/studio-media/full/cps-2432.webp',
    coverAlt:
      'Couple and bridal heritage portrait standing by sandstone arches — pre-wedding photography in Haryana',
    sections: [
      {
        heading: 'Locations, Timing & Outfit Planning Across Haryana',
        paragraphs: [
          'Whether you prefer heritage sandstone courtyards, mustard-field morning mist near Charkhi Dadri and Bhiwani, open Aravalli horizons toward Mahendragarh and Gurugram, or quiet architectural backdrops across NCR, we plan locations around golden-hour light rather than midday glare.',
          'Couples receive straightforward wardrobe, color-palette, and pacing notes ahead of the shoot so every change flows naturally without feeling rushed.',
        ],
      },
      {
        heading: 'Natural Chemistry Over Forced Acrobatics',
        paragraphs: [
          'Great pre-wedding frames come from subtle movement, conversation, and calm framing. Our direction stays gentle so even camera-shy couples walk away with relaxed portraits and confidence for their wedding day.',
        ],
      },
    ],
    highlights: [
      'Sunrise and golden-hour scheduling tailored to season and venue',
      'Two to three curated wardrobe looks with pacing guidance',
      'Option to include a short pre-wedding cinema teaser',
      'Available across Charkhi Dadri, Bhiwani, Rohtak, Hisar & NCR locations',
    ],
    relatedSlugs: [
      'wedding-photography',
      'ring-ceremony-photography',
      'fashion-shoot',
    ],
  },
  {
    slug: 'ring-ceremony-photography',
    portfolioCategory: 'Ring Ceremony',
    blogCategory: 'Wedding Photography',
    title: 'Ring Ceremony Photography',
    seoTitle: 'Ring Ceremony & Engagement Photographer in Haryana',
    metaDescription:
      'Engagement and ring ceremony photography in Charkhi Dadri, Bhiwani, Rohtak, and Jhajjar. Clean coverage of rituals, rings, family blessings, and evening celebrations.',
    keywords:
      'Ring Ceremony Photography, Engagement Photographer Charkhi Dadri, Sagai Photographer Haryana',
    eyebrow: 'Service 03 · Ring Ceremony',
    h1: 'Ring Ceremony & Engagement Photography in Haryana',
    lead: 'Covering sagai and ring-exchange gatherings with warmth, sharp close-up details, and crisp portraits of both families coming together.',
    coverImage: '/studio-media/full/5d3a1620.webp',
    coverAlt:
      'Intricate kundan jewelry and mehndi hands in warm ring ceremony lighting — Chitrakala Production',
    sections: [
      {
        heading: 'Marking the First Shared Family Gathering',
        paragraphs: [
          'An engagement or sagai ceremony often brings two families together for the very first time in full celebration. We balance clean documentation of traditional tilak and ring exchanges with relaxed couple portraits before the stage schedule gets crowded.',
          'Special attention goes toward rings, heirloom gifts, parents’ reactions, and clean group photographs against warm hall decor.',
        ],
      },
      {
        heading: 'Flexible Half-Day & Evening Coverage Across Nearby Towns',
        paragraphs: [
          'Ring ceremonies in Charkhi Dadri, Bhiwani, Jhajjar, Rohtak, and Rewari frequently span late afternoon into dinner. We tailor crew size to match your venue — from solo lead coverage for home functions to full photo-plus-film teams for banquet evenings.',
        ],
      },
    ],
    highlights: [
      'Pre-ceremony couple & close-family portrait window',
      'Clean macro frames of rings, thali, and mehndi details',
      'Controlled lighting for indoor banquet & evening sangeet stages',
      'Seamless bundled option when booking your wedding dates together',
    ],
    relatedSlugs: [
      'wedding-photography',
      'pre-wedding-photography',
      'event-photography',
    ],
  },
  {
    slug: 'fashion-shoot',
    portfolioCategory: 'Fashion Shoot',
    blogCategory: 'Fashion Photography',
    title: 'Fashion Shoot',
    seoTitle: 'Fashion Shoot & Editorial Portfolio Photographer Haryana',
    metaDescription:
      'Studio and on-location fashion photography in Charkhi Dadri, Rohtak, and Haryana for designers, boutiques, models, and bridal labels by Chitrakala Production.',
    keywords:
      'Fashion Photography Haryana, Fashion Shoot Charkhi Dadri, Bridal Lookbook Photographer Haryana',
    eyebrow: 'Service 04 · Fashion',
    h1: 'Fashion Photography & Lookbook Direction in Haryana',
    lead: 'Structured lighting, crisp drape texture, and editorial framing for boutique apparel labels, jewelry designers, and individual model portfolios.',
    coverImage: '/studio-media/full/9i1a1098-1.webp',
    coverAlt:
      'Editorial fashion portrait with layered pearls and satin gloves under sculpted studio light',
    sections: [
      {
        heading: 'Studio Sculpted Light & Outdoor Editorial Locations',
        paragraphs: [
          'From minimalist high-contrast studio lighting that highlights embroidery and silhouette cuts to outdoor architecture lookbooks, each fashion shoot is planned around garment texture, true-to-life color rendering, and expressive posing direction.',
          'Our director Sanjay holds a Post Graduate Diploma in Photography from AAFT (Best Student, 120th Batch), bringing formal lighting craft to fashion and jewelry campaigns across Haryana.',
        ],
      },
      {
        heading: 'Built for Boutiques, Bridal Houses & Individual Portfolios',
        paragraphs: [
          'Whether updating seasonal ethnic collections in Charkhi Dadri, Rohtak, Bhiwani, or Gurugram, or creating fresh portrait books for talent and creators, we deliver web-ready and print-resolution files cleanly sorted by look.',
        ],
      },
    ],
    highlights: [
      'True-to-cloth color accuracy for silk, velvet, kundan, and bridal couture',
      'Guided posing & frame composition tailored to garment flow',
      'Studio backdrop setups or heritage/modern location coordination',
      'High-resolution print plates plus social crop deliverables',
    ],
    relatedSlugs: [
      'portrait-photography',
      'product-photography',
      'wedding-photography',
    ],
  },
  {
    slug: 'event-photography',
    portfolioCategory: 'Event Photography',
    blogCategory: 'Event Photography',
    title: 'Event Photography',
    seoTitle: 'Event Photography in Charkhi Dadri & Across Haryana',
    metaDescription:
      'Professional event photography in Charkhi Dadri, Bhiwani, Rohtak, Hisar, and Haryana for cultural programs, corporate meets, inaugurations, and milestone functions.',
    keywords:
      'Event Photographer in Charkhi Dadri, Event Photography Haryana, Corporate Event Photographer Haryana',
    eyebrow: 'Service 05 · Events',
    h1: 'Event Photography for Milestones & Institutions in Haryana',
    lead: 'Reliable, punctual event coverage capturing keynote moments, stage atmosphere, guest interactions, and institutional scale across Haryana.',
    coverImage: '/studio-media/full/dsc-1989.webp',
    coverAlt:
      'Balanced indoor celebration framing with crisp natural color — event photography in Haryana',
    sections: [
      {
        heading: 'Cultural Functions, Inaugurations & Corporate Gatherings',
        paragraphs: [
          'Live events move fast without second takes. From business openings, college fests, and institutional ceremonies in Rohtak and Hisar to multi-family anniversaries and milestone celebrations in Charkhi Dadri, we cover both wide stage atmosphere and crisp close-range portraits.',
        ],
      },
      {
        heading: 'Fast Turnaround for Press, Social & Archival Use',
        paragraphs: [
          'For public and corporate events needing quick social updates or press highlights, we can deliver a curated highlight batch promptly alongside the complete sorted gallery.',
        ],
      },
    ],
    highlights: [
      'Stage, speaker, audience & candid networking coverage',
      'Discreet movement suited to formal halls and outdoor pandals',
      'Prompt highlight exports when rapid sharing is needed',
      'Direct travel from Charkhi Dadri across Haryana and NCR',
    ],
    relatedSlugs: [
      'birthday-shoot',
      'ring-ceremony-photography',
      'portrait-photography',
    ],
  },
  {
    slug: 'portrait-photography',
    portfolioCategory: 'Portrait Photography',
    blogCategory: 'Portrait Photography',
    title: 'Portrait Photography',
    seoTitle: 'Portrait Photography Studio in Charkhi Dadri & Haryana',
    metaDescription:
      'Classic, monochrome, and editorial portrait photography in Charkhi Dadri, Haryana by Chitrakala Production. Individual, couple, artist, and multi-generational family portraits.',
    keywords:
      'Portrait Photography Haryana, Portrait Studio Charkhi Dadri, Bridal Portraits Haryana',
    eyebrow: 'Service 06 · Portraits',
    h1: 'Portrait Photography Rooted in Character & Stillness',
    lead: 'Direct, unhurried portraiture for individuals, brides, grooms, artists, and families looking for frames that remain timeless in print.',
    coverImage: '/studio-media/full/5d3a1654.webp',
    coverAlt:
      'Monochrome veiled bridal portrait in sculpted window light — portrait photography studio Haryana',
    sections: [
      {
        heading: 'Classic Studio Portraiture & Natural Window Light',
        paragraphs: [
          'Every portrait session strips away clutter so posture, expression, and directional light carry the frame. Whether photographed in our Charkhi Dadri space, a quiet family courtyard, or an executive office in Rohtak or Gurugram, we guide small adjustments in chin angle, hands, and breathing so portraits feel composed rather than stiff.',
        ],
      },
      {
        heading: 'Bridal, Groom & Generational Heirloom Prints',
        paragraphs: [
          'Alongside standalone studio portraits, Chitrakala Production dedicates protected portrait windows during weddings and family visits so grandparents, parents, and children share lasting framed photographs.',
        ],
      },
    ],
    highlights: [
      'Color and monochrome fine-art portrait finishing',
      'Available at Charkhi Dadri studio or on location across Haryana',
      'Ideal for personal milestones, executive headshots & bridal portraits',
      'Archival print-ready resolution with natural skin texture',
    ],
    relatedSlugs: [
      'fashion-shoot',
      'wedding-photography',
      'maternity-shoot',
    ],
  },
  {
    slug: 'product-photography',
    portfolioCategory: 'Product Photography',
    blogCategory: 'Photography Tips',
    title: 'Product Photography',
    seoTitle: 'Product Photography Services in Haryana & Charkhi Dadri',
    metaDescription:
      'Clean commercial product photography in Haryana and Charkhi Dadri for e-commerce, jewelry, packaging, handicrafts, and local brands by Chitrakala Production.',
    keywords:
      'Product Photography Haryana, Commercial Photographer Charkhi Dadri, Ecommerce Product Shoot Haryana',
    eyebrow: 'Service 07 · Commercial',
    h1: 'Product Photography for Brands & Makers Across Haryana',
    lead: 'Color-accurate, crisp commercial frames for jewelry, packaged goods, skincare, textiles, and D2C storefronts built in Haryana.',
    coverImage: '/studio-media/full/5d3a1612.webp',
    coverAlt:
      'Close-up craftsmanship texture and specular lighting study — product photography in Haryana',
    sections: [
      {
        heading: 'Clean E-Commerce Plates & Styled Brand Frames',
        paragraphs: [
          'Online buyers inspect materials within seconds. Using controlled studio strobes, diffusion modifiers, and calibrated color profiles, we eliminate harsh reflections on metallic packaging, glass bottles, cosmetics, and gold jewelry.',
          'Whether you need neutral catalog angles for Amazon/Flipkart/Shopify listings or styled hero visuals for brand websites, every frame is cropped and toned for sharp mobile viewing.',
        ],
      },
      {
        heading: 'Convenient Drop-Off or On-Site Business Shoots',
        paragraphs: [
          'Brands near Charkhi Dadri, Bhiwani, Rohtak, and Jhajjar can ship or bring smaller SKUs directly to our studio setup, while larger manufacturing or showroom shoots are photographed cleanly on site.',
        ],
      },
    ],
    highlights: [
      'Sharp detail across glass, brushed metal, fabric & packaging',
      'Consistent framing angles for unified storefront catalogs',
      'Both clean neutral backgrounds and tactile lifestyle compositions',
      'Web-optimized aspect ratios ready for listings & Instagram',
    ],
    relatedSlugs: [
      'food-photography',
      'fashion-shoot',
      'portrait-photography',
    ],
  },
  {
    slug: 'maternity-shoot',
    portfolioCategory: 'Maternity Shoot',
    blogCategory: 'Inspiration & Ideas',
    title: 'Maternity Shoot',
    seoTitle: 'Maternity Photography & Shoot in Charkhi Dadri, Haryana',
    metaDescription:
      'Gentle, private maternity photography in Charkhi Dadri, Bhiwani, Rohtak, and Haryana capturing expecting mothers and families with grace and natural comfort.',
    keywords:
      'Maternity Photography Haryana, Maternity Shoot Charkhi Dadri, Pregnancy Photoshoot Haryana',
    eyebrow: 'Service 08 · Maternity',
    h1: 'Maternity Photography Shaped Around Calm & Comfort',
    lead: 'Warm, dignified portraits celebrating the quiet weeks before welcoming your child — photographed at a gentle pace with complete privacy.',
    coverImage: '/studio-media/full/dsc-2024.webp',
    coverAlt:
      'Soft natural window glow framing gentle maternity and portrait stillness — Chitrakala Production',
    sections: [
      {
        heading: 'Unhurried Pacing in Home, Studio, or Garden Light',
        paragraphs: [
          'Comfort leads every maternity session. Typically scheduled between 28 and 34 weeks, sessions incorporate ample rest pauses, soft natural light, and welcoming direction for both partners and older siblings.',
          'Families across Charkhi Dadri, Bhiwani, Jhajjar, and Rohtak choose between private indoor window-light portraits at home or serene evening garden and studio setups.',
        ],
      },
      {
        heading: 'Refined Retouching Preserving Genuine Warmth',
        paragraphs: [
          'Rather than heavy artificial filters or dated props, we emphasize draped textiles, natural skin tones, gentle silhouettes, and heartfelt connection ready to sit alongside newborn photographs later.',
        ],
      },
    ],
    highlights: [
      'Private, comfortable home, studio, or golden-hour outdoor options',
      'Seated, resting, and partner-inclusive frame compositions',
      'Simple pastel or classic draped styling notes provided beforehand',
      'Easy bundled option with newborn/baby milestone coverage',
    ],
    relatedSlugs: [
      'baby-shoot',
      'portrait-photography',
      'birthday-shoot',
    ],
  },
  {
    slug: 'baby-shoot',
    portfolioCategory: 'Baby Shoot',
    blogCategory: 'Behind the Lens',
    title: 'Baby Shoot',
    seoTitle: 'Baby Shoot & Infant Photography in Charkhi Dadri, Haryana',
    metaDescription:
      'Safe, natural-light baby photography and milestone shoots in Charkhi Dadri, Bhiwani, and Haryana. Capturing newborn hands, family warmth, and first-year joy.',
    keywords:
      'Baby Photography Haryana, Baby Shoot Charkhi Dadri, Newborn Photographer Haryana',
    eyebrow: 'Service 09 · Baby & Family',
    h1: 'Baby Shoot & Early Childhood Portraits in Haryana',
    lead: 'Patience-first newborn and infant portraits photographed gently at home or studio without harsh flash or rushed poses.',
    coverImage: '/studio-media/full/01.webp',
    coverAlt:
      'Warm timeless family and childhood atmosphere in soft natural lighting — Chitrakala Production',
    sections: [
      {
        heading: 'Gentle Lighting & Baby-Led Rhythm',
        paragraphs: [
          'Newborns and toddlers set their own schedule. We build extra time around feeding, naps, and cuddling, using soft diffused daylight or bounced continuous studio light instead of jarring direct flash.',
          'Parents and grandparents are naturally woven into frames so the photographs capture how small your baby once felt in everyone’s arms.',
        ],
      },
      {
        heading: 'Newborn Weeks Through Six-Month & First-Year Milestones',
        paragraphs: [
          'Families in Charkhi Dadri, Bhiwani, Rohtak, and Jhajjar book both quiet home newborn visits and playful crawling or cake-smash milestone sessions around six to twelve months.',
        ],
      },
    ],
    highlights: [
      'Home-visit convenience across Charkhi Dadri & nearby districts',
      'Soft baby-safe lighting without harsh direct strobes',
      'Natural candid interactions with parents, siblings & grandparents',
      'Timeless color grading free of distracting novelty graphics',
    ],
    relatedSlugs: [
      'maternity-shoot',
      'birthday-shoot',
      'portrait-photography',
    ],
  },
  {
    slug: 'birthday-shoot',
    portfolioCategory: 'Birthday Shoot',
    blogCategory: 'Event Photography',
    title: 'Birthday Shoot',
    seoTitle: 'Birthday Shoot & Celebration Photographer in Charkhi Dadri',
    metaDescription:
      'Candid birthday photography in Charkhi Dadri, Bhiwani, Rohtak, and Haryana for first birthdays, kids’ parties, and milestone family gatherings.',
    keywords:
      'Birthday Photography Haryana, Birthday Shoot Charkhi Dadri, Kids Birthday Photographer Haryana',
    eyebrow: 'Service 10 · Birthdays',
    h1: 'Birthday Shoot & Family Celebration Photography in Haryana',
    lead: 'From a child’s chaotic first-birthday cake table to milestone family dinners for elders, photographed with warmth and energy.',
    coverImage: '/studio-media/full/dsc-2058.webp',
    coverAlt:
      'Unscripted candid laughter and warm indoor celebration portrait — Chitrakala Production',
    sections: [
      {
        heading: 'First Birthdays, Kids Parties & Elder Milestones',
        paragraphs: [
          'Birthday gatherings move quickly — guests arrive, kids race around decor, candles get blown out in seconds, and extended family pauses rarely happen twice. We arrive early to photograph untouched cake, floral, and room setup before candid guest moments begin.',
        ],
      },
      {
        heading: 'Candid Laughter Plus Clean Family Table Portraits',
        paragraphs: [
          'Alongside unscripted reactions, we coordinate brisk, cheerful family portraits so every visiting aunt, uncle, and grandparent goes home represented cleanly in the celebration album.',
        ],
      },
    ],
    highlights: [
      'Early decor, cake & invitation detail documentation',
      'Energetic candid coverage of children, games & cake-cutting',
      'Organized family and friends group portrait flow',
      'Optional short highlight video reel alongside still gallery',
    ],
    relatedSlugs: [
      'baby-shoot',
      'event-photography',
      'maternity-shoot',
    ],
  },
  {
    slug: 'food-photography',
    portfolioCategory: 'Food Photography',
    blogCategory: 'Photography Tips',
    title: 'Food Photography',
    seoTitle: 'Food Photography for Restaurants & Brands in Haryana',
    metaDescription:
      'Appetizing food photography in Haryana, Charkhi Dadri, Rohtak, and Gurugram for restaurants, cafes, sweet shops, caterers, and packaged food brands.',
    keywords:
      'Food Photography Haryana, Restaurant Menu Photographer Haryana, Food Shoot Charkhi Dadri',
    eyebrow: 'Service 11 · Culinary',
    h1: 'Food Photography for Kitchens, Cafes & Menus in Haryana',
    lead: 'Rich textures, natural steam, and authentic plating photographed on location at your kitchen, cafe, bakery, or catering showcase.',
    coverImage: '/studio-media/full/02.webp',
    coverAlt:
      'Warm ambient color and atmospheric depth crafted for editorial storytelling — Chitrakala Production',
    sections: [
      {
        heading: 'Crafted for Menus, Delivery Apps & Sweet Houses',
        paragraphs: [
          'Whether launching a specialty cafe in Rohtak or Gurugram, refreshing a heritage mithai catalog in Charkhi Dadri or Bhiwani, or photographing wedding catering spreads for social media, fresh lighting direction makes every dish look appetizing without losing authenticity.',
        ],
      },
      {
        heading: 'On-Site Kitchen Workflow With Tethered Review',
        paragraphs: [
          'Because freshly plated dishes change rapidly, we set controlled directional lighting near your kitchen pass so chefs plate, inspect composition immediately, and keep service flowing smoothly.',
        ],
      },
    ],
    highlights: [
      'Overhead flat-lays, 45-degree hero plates & ingredient texture close-ups',
      'Suited for printed menus, Zomato/Swiggy thumbnails & Instagram reels',
      'Natural warm color rendering without unnatural saturation',
      'Available across Charkhi Dadri, Bhiwani, Rohtak, Hisar & NCR',
    ],
    relatedSlugs: [
      'product-photography',
      'event-photography',
      'fashion-shoot',
    ],
  },
];

export const LOCATION_PAGES_SEO = [
  {
    slug: 'photography-in-charkhi-dadri',
    cityName: 'Charkhi Dadri',
    seoTitle: 'Photography Studio in Charkhi Dadri, Haryana',
    metaDescription:
      'Chitrakala Production at Paras Wali Gali, Charkhi Dadri, Haryana 127306. Local wedding photographer, pre-wedding, portrait, event, and studio photography led by Sanjay.',
    keywords:
      'Photography Studio in Charkhi Dadri, Photographer in Charkhi Dadri, Wedding Photographer in Charkhi Dadri, Pre Wedding Photographer in Charkhi Dadri, Photography Studio near Charkhi Dadri',
    eyebrow: 'Studio Home Base · Charkhi Dadri',
    h1: 'Photography Studio in Charkhi Dadri — Home of Chitrakala Production',
    lead: 'Visit our studio in Paras Wali Gali, Charkhi Dadri (Haryana 127306) to meet Sanjay in person, review print philosophy, and plan your celebration with complete clarity.',
    heroImage: '/studio-media/full/sanjay-director.webp',
    heroAlt:
      'Sanjay, founder and director of Chitrakala Production photography studio in Charkhi Dadri',
    travelNote: 'Studio Headquarters · Paras Wali Gali, Charkhi Dadri, Haryana 127306',
    introParagraphs: [
      'Chitrakala Production is rooted right here in Charkhi Dadri. Rather than coordinating everything distantly online, couples and local families are welcome to meet lead photographer Sanjay at Paras Wali Gali, discuss ceremony timelines face-to-face, and confirm coverage tailored to local traditions.',
      'From neighborhood courtyard weddings across Dadri town, Badhra, and Bond Kalan to portrait, maternity, baby, birthday, event, and commercial shoots for Dadri businesses, every assignment starts straight from home ground.',
    ],
    localAdvantages: [
      'Zero outstation transit fees or accommodation overhead inside Charkhi Dadri district',
      'Direct in-person studio consultations for wedding timelines & family requests',
      'AAFT-trained still photography & calm documentary direction led directly by Sanjay',
      'Fast local support for portrait, baby, birthday, product, and food shoots',
    ],
    popularServices: [
      'wedding-photography',
      'pre-wedding-photography',
      'ring-ceremony-photography',
      'portrait-photography',
      'baby-shoot',
      'event-photography',
    ],
    nearbyLinks: [
      { label: 'Bhiwani Coverage (~30 km)', to: '/photography-in-bhiwani' },
      { label: 'Rohtak Coverage', to: '/photography-in-rohtak' },
      { label: 'Jhajjar Coverage', to: '/photography-in-jhajjar' },
      { label: 'All Haryana Service Areas', to: '/areas-we-serve' },
    ],
  },
  {
    slug: 'photography-in-bhiwani',
    cityName: 'Bhiwani',
    seoTitle: 'Wedding & Event Photographer in Bhiwani, Haryana',
    metaDescription:
      'Book Chitrakala Production for wedding photography, pre-wedding shoots, ring ceremony, and event photography in Bhiwani, Haryana. Travelling directly from nearby Charkhi Dadri.',
    keywords:
      'Photographer in Bhiwani, Wedding Photographer in Bhiwani, Pre Wedding Photography Bhiwani, Event Photographer Bhiwani Haryana',
    eyebrow: 'Haryana Region · Bhiwani District',
    h1: 'Wedding & Portrait Photography in Bhiwani',
    lead: 'Just thirty minutes up the Dadri–Bhiwani corridor — full Chitrakala Production photography and film crews arriving fresh for morning rituals and evening celebrations across Bhiwani.',
    heroImage: '/studio-media/full/dsc-2094.webp',
    heroAlt:
      'Golden hour Indian bridal profile portrait — wedding photography services in Bhiwani, Haryana',
    travelNote:
      'Served directly from our Charkhi Dadri studio (no separate Bhiwani branch — short 30–40 min crew commute)',
    introParagraphs: [
      'Because Charkhi Dadri and Bhiwani sit neighbors along the same corridor, our full still photography and cinema unit reaches Bhiwani venues as smoothly as a hometown shoot. Families booking multi-day celebrations avoid long highway delays or fragmented local subcontractors.',
      'We cover home courtyard ceremonies across Bhiwani city, Tosham, Siwani, and Bawani Khera, banquet sangeet evenings, quiet pre-wedding sessions in golden countryside light, and family milestone shoots.',
    ],
    localAdvantages: [
      'Direct morning arrival in Bhiwani from nearby Charkhi Dadri without multi-day hotel logistics',
      'Full availability for 1-day ring ceremonies through 3-day wedding & vidaai schedules',
      'Consistent color grading and direct creative oversight by Sanjay',
      'In-person pre-event meetings easy in Dadri or on video/phone call',
    ],
    popularServices: [
      'wedding-photography',
      'pre-wedding-photography',
      'ring-ceremony-photography',
      'maternity-shoot',
      'birthday-shoot',
      'event-photography',
    ],
    nearbyLinks: [
      { label: 'Charkhi Dadri Home Studio', to: '/photography-in-charkhi-dadri' },
      { label: 'Rohtak Coverage', to: '/photography-in-rohtak' },
      { label: 'Jhajjar Coverage', to: '/photography-in-jhajjar' },
      { label: 'All Haryana Service Areas', to: '/areas-we-serve' },
    ],
  },
  {
    slug: 'photography-in-rohtak',
    cityName: 'Rohtak',
    seoTitle: 'Wedding, Banquet & Commercial Photographer in Rohtak',
    metaDescription:
      'Candid wedding photography, pre-wedding sessions, fashion lookbooks, and event photography in Rohtak, Haryana by Chitrakala Production (studio base in Charkhi Dadri).',
    keywords:
      'Wedding Photographer in Rohtak, Photography Services in Rohtak, Pre Wedding Shoot Rohtak, Event Photographer Rohtak Haryana',
    eyebrow: 'Haryana Region · Rohtak Corridor',
    h1: 'Wedding, Editorial & Event Photography in Rohtak',
    lead: 'Serving Rohtak’s banquet venues, family residences, cafes, and institutions with disciplined lighting and unhurried visual storytelling.',
    heroImage: '/studio-media/full/cps-2422.webp',
    heroAlt:
      'Editorial bridal portrait in teal attire and courtyard greens — wedding photography in Rohtak, Haryana',
    travelNote:
      'Served on assignment from our Charkhi Dadri studio via NH-334B / Rohtak corridor (no separate Rohtak office)',
    introParagraphs: [
      'Rohtak hosts large-scale wedding resorts along the Delhi bypass, bustling family homes, boutique fashion businesses, and active campus events. Lighting mixed indoor banquet halls accurately without losing natural skin tones requires careful strobe placement and disciplined post-production.',
      'From our Charkhi Dadri studio base, Chitrakala Production accepts scheduled wedding, pre-wedding, fashion, commercial food, product, and corporate event bookings throughout Rohtak and surrounding towns like Meham and Kalanaur.',
    ],
    localAdvantages: [
      'Balanced off-camera lighting tailored for high-ceiling Rohtak banquet halls and outdoor lawns',
      'Full crew coverage for sangeet, cocktail evenings, ring ceremonies, and pheras',
      'Commercial fashion, product, and menu photography for Rohtak boutiques & cafes',
      'Unified studio contract with transparent deliverables from one dedicated team',
    ],
    popularServices: [
      'wedding-photography',
      'fashion-shoot',
      'food-photography',
      'event-photography',
      'pre-wedding-photography',
      'product-photography',
    ],
    nearbyLinks: [
      { label: 'Charkhi Dadri Home Studio', to: '/photography-in-charkhi-dadri' },
      { label: 'Bhiwani Coverage', to: '/photography-in-bhiwani' },
      { label: 'Jhajjar Coverage', to: '/photography-in-jhajjar' },
      { label: 'All Haryana Service Areas', to: '/areas-we-serve' },
    ],
  },
  {
    slug: 'photography-in-jhajjar',
    cityName: 'Jhajjar',
    seoTitle: 'Wedding & Ring Ceremony Photographer in Jhajjar, Haryana',
    metaDescription:
      'Chitrakala Production covers weddings, ring ceremonies, pre-wedding shoots, and family photography in Jhajjar and Bahadurgarh, Haryana from our Charkhi Dadri studio.',
    keywords:
      'Wedding Photographer in Jhajjar, Photographer in Jhajjar Haryana, Ring Ceremony Photographer Jhajjar, Pre Wedding Bahadurgarh',
    eyebrow: 'Haryana Region · Jhajjar & Bahadurgarh Belt',
    h1: 'Wedding & Celebration Photography in Jhajjar',
    lead: 'Bridging South-Central Haryana and the NCR border — candid wedding, ring ceremony, and family photography across Jhajjar, Beri, and Bahadurgarh.',
    heroImage: '/studio-media/full/5d3a1637.webp',
    heroAlt:
      'Bride framed softly inside crimson veil — wedding and ceremony photography in Jhajjar, Haryana',
    travelNote:
      'Served directly on assignment from our Charkhi Dadri home studio (no separate Jhajjar branch office)',
    introParagraphs: [
      'Neighbouring Charkhi Dadri to the east, Jhajjar and Bahadurgarh connect traditional village and town festivities with highway farmhouses bordering Delhi NCR. Many families host intimate home rasms in Jhajjar alongside larger evening functions toward Bahadurgarh.',
      'Chitrakala Production travels seamlessly between both with our Charkhi Dadri team — keeping candid documentary continuity across every day of the wedding.',
    ],
    localAdvantages: [
      'Short highway commute from Charkhi Dadri straight into Jhajjar town, Beri & Bahadurgarh',
      'Seamless coverage spanning traditional home ceremonies and NCR-border banquet venues',
      'Dedicated bridal, groom, maternity, baby & family portrait sessions',
      'Direct phone & WhatsApp planning with lead photographer Sanjay',
    ],
    popularServices: [
      'wedding-photography',
      'ring-ceremony-photography',
      'pre-wedding-photography',
      'baby-shoot',
      'maternity-shoot',
      'birthday-shoot',
    ],
    nearbyLinks: [
      { label: 'Charkhi Dadri Home Studio', to: '/photography-in-charkhi-dadri' },
      { label: 'Bhiwani Coverage', to: '/photography-in-bhiwani' },
      { label: 'Rohtak Coverage', to: '/photography-in-rohtak' },
      { label: 'All Haryana Service Areas', to: '/areas-we-serve' },
    ],
  },
];

export const SERVICE_BY_SLUG = Object.fromEntries(
  SERVICES_SEO.map((service) => [service.slug, service])
);

export const SERVICE_BY_PORTFOLIO_CATEGORY = Object.fromEntries(
  SERVICES_SEO.map((service) => [service.portfolioCategory, service])
);

export const LOCATION_BY_SLUG = Object.fromEntries(
  LOCATION_PAGES_SEO.map((loc) => [loc.slug, loc])
);
