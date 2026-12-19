export const BLOG_CATEGORIES = [
  'Wedding Photography',
  'Pre-Wedding Photography',
  'Photography Tips',
  'Wedding Planning',
  'Event Photography',
  'Portrait Photography',
  'Fashion Photography',
  'Behind the Lens',
  'Inspiration & Ideas',
];

export const BLOG_CATEGORY_DEFINITIONS = BLOG_CATEGORIES.map((name, idx) => ({
  name,
  slug: name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, ''),
  display_order: idx + 1,
  is_active: true,
}));

export const ALL_BLOG_CATEGORIES_LABEL = 'All Articles';
