export const PHOTOGRAPHY_CATEGORIES = [
  'Wedding Photography',
  'Pre-Wedding',
  'Ring Ceremony',
  'Fashion Shoot',
  'Event Photography',
  'Portrait Photography',
  'Product Photography',
  'Maternity Shoot',
  'Baby Shoot',
  'Birthday Shoot',
  'Food Photography',
];

export const PHOTOGRAPHY_CATEGORY_DEFINITIONS = PHOTOGRAPHY_CATEGORIES.map(
  (name, index) => ({
    name,
    slug: name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, ''),
    scope: 'album',
    display_order: index + 1,
    is_active: true,
  })
);

export const ALL_CATEGORIES_LABEL = 'All Categories';
