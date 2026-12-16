-- ==============================================================================
-- Chitrakala Production — Optional Verified Services Seed
-- Run manually in Supabase SQL Editor after migrations if you want `services`
-- pre-populated with Chitrakala Production's 9 verified studio offerings.
-- Zero fictional client data, albums, or testimonials are included.
-- ==============================================================================

INSERT INTO public.services (title, description, is_active, display_order)
VALUES
  (
    'Wedding Photography',
    'Unobtrusive multi-day wedding photography shaped around quiet emotion, ceremony cadence, and family warmth.',
    true,
    1
  ),
  (
    'Pre-Wedding Photography',
    'Unhurried pre-wedding photography framed in open courtyards and evening light before celebrations begin.',
    true,
    2
  ),
  (
    'Bridal & Groom Portraits',
    'Quiet bridal photography and groom portraits honoring handwoven textiles, heirloom gold, and calm anticipation.',
    true,
    3
  ),
  (
    'Engagement / Ring Ceremony',
    'Measured documentation of ring exchanges, elders'' blessings, and evening gatherings.',
    true,
    4
  ),
  (
    'Baby & Family Photography',
    'Natural portraits keeping early childhood milestones and multi-generational family bonds close.',
    true,
    5
  ),
  (
    'Post-Wedding Photography',
    'Relaxed portrait sessions after the vows, once the pace of the festivities has softened.',
    true,
    6
  ),
  (
    'Cinematic Wedding Films',
    'Cinematic wedding films built around live ceremony voices, ambient sound, and unhurried editing rhythm.',
    true,
    7
  ),
  (
    'Traditional Photography & Videography',
    'Complete, structured wedding videography and still coverage ensuring every ritual is faithfully recorded.',
    true,
    8
  ),
  (
    'Aerial Photography',
    'Elevated frames showing venue scale, processions, and open-air twilight gatherings.',
    true,
    9
  )
ON CONFLICT DO NOTHING;
