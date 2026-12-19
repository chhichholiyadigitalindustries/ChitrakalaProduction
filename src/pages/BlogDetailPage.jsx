import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { STUDIO_INFO } from '../config/studio.js';
import { sanitizeBlogHtml } from '../lib/blogContent.js';
import { fetchBlogBySlug } from '../services/blogService.js';
import EditorialFrame from '../components/media/EditorialFrame';
import DataStateNotice from '../components/ui/DataStateNotice';
import LightboxModal from '../components/ui/LightboxModal';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { search } = useLocation();
  const previewDraft = useMemo(
    () => new URLSearchParams(search).get('cms_preview') === '1',
    [search]
  );

  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [lightboxItems, setLightboxItems] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const loadArticle = useCallback(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setLightboxIndex(-1);

    fetchBlogBySlug(slug, { previewDraft })
      .then((res) => {
        if (!mounted) return;
        setBundle(res.data || null);
        setError(res.error || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setBundle(null);
        setError(err?.message || 'Unable to load blog article.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug, previewDraft]);

  useEffect(() => {
    return loadArticle();
  }, [loadArticle]);

  const sanitizedHtml = useMemo(
    () => sanitizeBlogHtml(bundle?.post?.contentHtml || ''),
    [bundle?.post?.contentHtml]
  );

  // Collect all inspectable images on the article for Lightbox viewing
  const allLightboxImages = useMemo(() => {
    if (!bundle?.post) return [];
    const post = bundle.post;
    const list = [];
    const seen = new Set();

    if (post.coverImage) {
      seen.add(post.coverImage);
      list.push({
        id: `cover-${post.id}`,
        thumbnailSrc: post.coverImage,
        fullSrc: post.coverImage,
        title: post.title,
        caption: post.excerpt || '',
        alt: post.coverAlt || post.title,
        category: post.category,
      });
    }

    (post.images || []).forEach((img, idx) => {
      if (img.src && !seen.has(img.src)) {
        seen.add(img.src);
        list.push({
          id: img.id || `blog-img-${idx}`,
          thumbnailSrc: img.src,
          fullSrc: img.src,
          title: img.caption || post.title,
          caption: img.caption || '',
          alt: img.alt || post.title,
          category: post.category,
        });
      }
    });

    return list;
  }, [bundle]);

  // Separate gallery section excludes images already embedded verbatim in contentHtml
  const extraGalleryImages = useMemo(() => {
    if (!bundle?.post?.images?.length) return [];
    const html = bundle.post.contentHtml || '';
    return bundle.post.images.filter((img) => !html.includes(img.src));
  }, [bundle]);

  const handleProseClick = (e) => {
    const imgEl = e.target?.closest?.('img');
    if (!imgEl) return;
    const src = imgEl.getAttribute('src');
    if (!src) return;
    const foundIdx = allLightboxImages.findIndex((item) => item.fullSrc === src);
    if (foundIdx >= 0) {
      setLightboxItems(allLightboxImages);
      setLightboxIndex(foundIdx);
    } else {
      setLightboxItems([
        {
          id: 'inline-img',
          thumbnailSrc: src,
          fullSrc: src,
          title: imgEl.getAttribute('alt') || bundle?.post?.title || 'Photograph',
          caption: imgEl.closest('figure')?.querySelector('figcaption')?.textContent || '',
          alt: imgEl.getAttribute('alt') || '',
        },
      ]);
      setLightboxIndex(0);
    }
  };

  if (loading) {
    return (
      <>
        <PageMeta
          title="Loading Article"
          description="Photography story and editorial guide by Chitrakala Production."
        />
        <section className="album-hero surface-obsidian">
          <div className="container container--narrow">
            <div
              className="editorial-skeleton editorial-frame--ratio-16-9"
              style={{ marginTop: '2rem' }}
            />
          </div>
        </section>
      </>
    );
  }

  if (error) {
    return (
      <section
        className="section surface-obsidian"
        style={{ paddingTop: 'calc(var(--header-height) + 4rem)' }}
      >
        <div className="container container--narrow">
          <DataStateNotice
            eyebrow="Blog Error"
            title="Unable to load this article"
            message={error}
            onRetry={loadArticle}
          />
        </div>
      </section>
    );
  }

  if (!bundle?.post) {
    return (
      <>
        <PageMeta title="Article Not Found" robots="noindex, follow" />
        <section
          className="section surface-obsidian"
          style={{ paddingTop: 'calc(var(--header-height) + 5rem)' }}
        >
          <div className="container container--narrow" style={{ textAlign: 'center' }}>
            <span className="eyebrow">Blog</span>
            <h1 className="heading-xl" style={{ marginTop: '1rem' }}>
              This article could not be{' '}
              <span className="italic-accent">found.</span>
            </h1>
            <p className="body-copy" style={{ marginTop: '1rem' }}>
              It may have moved or has not been published yet.
            </p>
            <div style={{ marginTop: '2rem' }}>
              <Link to="/blog" className="btn btn--primary">
                Return to Blog
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const { post, related, isDraftPreview } = bundle;
  const articleUrl =
    post.canonicalUrl ||
    `${STUDIO_INFO.siteUrl.replace(/\/$/, '')}/blog/${post.slug}`;
  const shareText = encodeURIComponent(`${post.title} — ${articleUrl}`);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(articleUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  return (
    <>
      <PageMeta
        title={post.seoTitle || post.title}
        description={post.metaDescription || post.excerpt || post.title}
        ogImage={post.ogImageUrl || post.coverImage}
        ogType="article"
        canonicalUrl={post.canonicalUrl || undefined}
        keywords={post.focusKeyword || post.tags.join(', ')}
        robots={isDraftPreview || !post.isPublished ? 'noindex, nofollow' : 'index, follow'}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ]}
        article={{
          headline: post.ogTitle || post.title,
          description: post.ogDescription || post.metaDescription || post.excerpt,
          images: allLightboxImages.map((i) => i.fullSrc),
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          authorName: post.authorName,
          category: post.category,
          keywords: [post.focusKeyword, ...post.tags].filter(Boolean).join(', '),
        }}
      />

      {isDraftPreview && (
        <div className="cms-preview-banner" role="status">
          <span>Draft Article Preview — Unpublished Article Visible Only to Admin</span>
          <Link to="/admin/dashboard/blogs" style={{ textDecoration: 'underline' }}>
            Return to Blog Manager
          </Link>
        </div>
      )}

      <article className="surface-obsidian">
        <header className="album-hero">
          <div className="container container--narrow">
            <nav className="blog-breadcrumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/blog">Blog</Link>
              <span aria-hidden="true">/</span>
              <span>{post.category}</span>
            </nav>

            <div className="page-hero__inner" style={{ marginTop: '1.25rem' }}>
              <span className="eyebrow">{post.category}</span>
              <h1 className="heading-hero">{post.title}</h1>
              {post.excerpt && <p className="lead">{post.excerpt}</p>}
            </div>

            <div className="album-meta-strip">
              <div className="album-meta-item">
                <span className="album-meta-item__label">Written By</span>
                <span className="album-meta-item__value">{post.authorName}</span>
              </div>
              {post.publishedDateFormatted && (
                <div className="album-meta-item">
                  <span className="album-meta-item__label">Published</span>
                  <time
                    dateTime={post.publishedAt}
                    className="album-meta-item__value"
                  >
                    {post.publishedDateFormatted}
                  </time>
                </div>
              )}
              <div className="album-meta-item">
                <span className="album-meta-item__label">Reading Time</span>
                <span className="album-meta-item__value">
                  {post.readingMinutes} min read
                </span>
              </div>
            </div>
          </div>
        </header>

        {post.coverImage && (
          <section className="section surface-charcoal" style={{ paddingBlock: 'clamp(2.25rem, 4vw, 3.5rem)' }}>
            <div className="container">
              <EditorialFrame
                src={post.coverImage}
                alt={post.coverAlt || post.title}
                aspectRatio="16/9"
                sizes="(max-width: 720px) 94vw, 88vw"
                eager
                priority
                hoverLabel="Inspect Full Photo"
                onSelect={() => {
                  const idx = allLightboxImages.findIndex(
                    (i) => i.fullSrc === post.coverImage
                  );
                  if (idx >= 0) {
                    setLightboxItems(allLightboxImages);
                    setLightboxIndex(idx);
                  }
                }}
              />
            </div>
          </section>
        )}

        <section className="section surface-obsidian">
          <div className="container container--narrow">
            <div
              className="blog-prose"
              onClick={handleProseClick}
              dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            />

            {extraGalleryImages.length > 0 && (
              <div className="blog-article-gallery">
                <div style={{ marginBottom: '2rem' }}>
                  <span className="eyebrow">Article Photographs</span>
                  <h2 className="heading-lg" style={{ marginTop: '0.4rem' }}>
                    Visual Highlights
                  </h2>
                </div>
                <div className="blog-images-grid">
                  {extraGalleryImages.map((img, idx) => (
                    <Reveal key={img.id || idx} delay={Math.min(idx * 55, 220)} variant="soft">
                      <EditorialFrame
                        src={img.src}
                        alt={img.alt || post.title}
                        title={img.caption || undefined}
                        aspectRatio="3/2"
                        sizes="(max-width: 720px) 94vw, 420px"
                        onSelect={() => {
                          const foundIdx = allLightboxImages.findIndex(
                            (i) => i.fullSrc === img.src
                          );
                          setLightboxItems(allLightboxImages);
                          setLightboxIndex(foundIdx >= 0 ? foundIdx : 0);
                        }}
                      />
                    </Reveal>
                  ))}
                </div>
              </div>
            )}

            {/* Tags & Social Sharing */}
            <div className="blog-footer-meta">
              {post.tags.length > 0 && (
                <div className="blog-tags-row" aria-label="Article tags">
                  <span className="blog-tags-row__label">Topics</span>
                  {post.tags.map((tag) => (
                    <span key={tag} className="blog-tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="blog-share-row">
                <span className="blog-tags-row__label">Share Article</span>
                <div className="blog-share-actions">
                  <a
                    href={`https://wa.me/?text=${shareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                  >
                    WhatsApp ↗
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                      articleUrl
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                  >
                    Facebook ↗
                  </a>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleCopyShareLink}
                  >
                    {copiedLink ? 'Link Copied ✓' : 'Copy Link'}
                  </button>
                </div>
              </div>
            </div>

            {/* Internal Studio Navigation CTA */}
            <div className="archive-notice" style={{ marginTop: '3rem' }}>
              <span className="eyebrow">Chitrakala Production Studio</span>
              <h2 className="archive-notice__title">
                Planning photography for your celebration?
              </h2>
              <p className="body-copy">
                Explore our curated category portfolios or connect with Sanjay
                and the team in Charkhi Dadri for wedding, pre-wedding, and
                portrait bookings across Haryana and Delhi NCR.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', marginTop: '0.35rem' }}>
                <Link to="/portfolio" className="btn btn--primary">
                  Explore Photography Gallery
                </Link>
                <Link to="/services" className="btn">
                  Photography Services
                </Link>
                <Link to="/areas-we-serve" className="btn">
                  Haryana Service Areas
                </Link>
                <Link to="/contact" className="btn">
                  Enquire With Studio
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Related Blog Suggestions */}
        {related && related.length > 0 && (
          <section className="section surface-charcoal">
            <div className="container">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  marginBottom: '2.5rem',
                }}
              >
                <div>
                  <span className="eyebrow">Continue Reading</span>
                  <h2 className="heading-lg" style={{ marginTop: '0.45rem' }}>
                    Related Stories &amp; Guides
                  </h2>
                </div>
                <Link to="/blog" className="link-editorial">
                  View All Articles →
                </Link>
              </div>

              <div className="blog-grid">
                {related.map((item) => (
                  <article key={item.id} className="blog-card">
                    {item.coverImage && (
                      <Link to={`/blog/${item.slug}`} className="blog-card__media">
                        <EditorialFrame
                          src={item.coverImage}
                          alt={item.coverAlt || item.title}
                          aspectRatio="3/2"
                          sizes="(max-width: 767px) 94vw, 31vw"
                        />
                      </Link>
                    )}
                    <div className="blog-card__meta">
                      <span className="eyebrow">{item.category}</span>
                      {item.publishedDateFormatted && (
                        <time className="blog-card__date">
                          {item.publishedDateFormatted}
                        </time>
                      )}
                    </div>
                    <h3 className="blog-card__title">
                      <Link to={`/blog/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <Link to={`/blog/${item.slug}`} className="link-editorial">
                      Read More →
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
      </article>

      <LightboxModal
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(-1)}
      />
    </>
  );
}
