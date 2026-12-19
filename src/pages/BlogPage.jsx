import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ALL_BLOG_CATEGORIES_LABEL,
  BLOG_CATEGORIES,
} from '../config/blogCategories.js';
import { getCachedQuery } from '../lib/queryCache.js';
import {
  fetchPublicBlogCategories,
  fetchPublishedBlogs,
} from '../services/blogService.js';
import EditorialFrame from '../components/media/EditorialFrame';
import DataStateNotice from '../components/ui/DataStateNotice';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';

const PAGE_SIZE = 6;
const DEFAULT_TABS = [ALL_BLOG_CATEGORIES_LABEL, ...BLOG_CATEGORIES];

export default function BlogPage() {
  const [categories, setCategories] = useState(DEFAULT_TABS);
  const [selectedCategory, setSelectedCategory] = useState(
    ALL_BLOG_CATEGORIES_LABEL
  );
  const [posts, setPosts] = useState([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    fetchPublicBlogCategories().then((cats) => {
      if (active && Array.isArray(cats) && cats.length > 0) {
        setCategories(cats);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const loadBlogs = useCallback(() => {
    let mounted = true;
    const warm = getCachedQuery('blog:published:all');
    if (warm && !warm.error) {
      const next =
        selectedCategory === ALL_BLOG_CATEGORIES_LABEL
          ? warm.data
          : warm.data.filter((p) => p.category === selectedCategory);
      setPosts(next);
      setVisibleCount(PAGE_SIZE);
      setError(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    fetchPublishedBlogs({ category: selectedCategory })
      .then((res) => {
        if (!mounted) return;
        setPosts(res.data || []);
        setVisibleCount(PAGE_SIZE);
        setError(res.error || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setPosts([]);
        setError(err?.message || 'Unable to load blog articles.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedCategory]);

  useEffect(() => {
    return loadBlogs();
  }, [loadBlogs]);

  const visiblePosts = posts.slice(0, visibleCount);
  const hasMore = visiblePosts.length < posts.length;

  return (
    <>
      <PageMeta
        pageKey="blog"
        title="Stories, Ideas & Inspiration — Wedding Photography Blog"
        description="Explore photography insights, creative inspiration, wedding stories and helpful guides from Chitrakala Production in Charkhi Dadri, Haryana."
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">Studio Journal · Blog</span>
            <h1 className="heading-hero">Stories, Ideas &amp; Inspiration</h1>
            <p className="lead">
              Explore photography insights, creative inspiration, wedding stories
              and helpful guides from Chitrakala Production.
            </p>
          </div>
        </div>
      </section>

      <section className="section surface-obsidian">
        <div className="container">
          <div
            className="filter-bar"
            role="tablist"
            aria-label="Filter blog articles by category"
          >
            {categories.map((cat) => {
              const active = cat === selectedCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`filter-tab ${active ? 'filter-tab--active' : ''}`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="blog-grid" aria-busy="true">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className="editorial-skeleton editorial-frame--ratio-3-2"
                />
              ))}
            </div>
          ) : error ? (
            <DataStateNotice
              eyebrow="Journal Error"
              title="Could not load blog articles"
              message={error}
              onRetry={loadBlogs}
            />
          ) : visiblePosts.length === 0 ? (
            <DataStateNotice
              eyebrow={
                selectedCategory === ALL_BLOG_CATEGORIES_LABEL
                  ? 'Studio Journal'
                  : selectedCategory
              }
              title={
                selectedCategory === ALL_BLOG_CATEGORIES_LABEL
                  ? 'No blog articles published yet'
                  : `No articles published in "${selectedCategory}" yet`
              }
              message="Published photography stories, wedding planning guides, and behind-the-lens articles from our studio appear here automatically."
              action={
                <Link to="/portfolio" className="btn">
                  Explore Photography Portfolio →
                </Link>
              }
            />
          ) : (
            <div key={selectedCategory}>
              <div className="blog-grid">
                {visiblePosts.map((post, idx) => (
                  <Reveal
                    key={post.id}
                    delay={Math.min((idx % 3) * 65, 195)}
                    variant="soft"
                  >
                    <article className="blog-card">
                      {post.coverImage && (
                        <Link
                          to={`/blog/${post.slug}`}
                          className="blog-card__media"
                          data-cursor="Read"
                        >
                          <EditorialFrame
                            src={post.coverImage}
                            alt={post.coverAlt || post.title}
                            aspectRatio="3/2"
                            eager={idx < 2}
                            priority={idx === 0}
                            sizes="(max-width: 767px) 94vw, (max-width: 1120px) 46vw, 31vw"
                          />
                        </Link>
                      )}

                      <div className="blog-card__meta">
                        <span className="eyebrow">{post.category}</span>
                        {post.publishedDateFormatted && (
                          <time
                            dateTime={post.publishedAt}
                            className="blog-card__date"
                          >
                            {post.publishedDateFormatted}
                          </time>
                        )}
                      </div>

                      <h2 className="blog-card__title">
                        <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                      </h2>

                      {post.excerpt && (
                        <p className="blog-card__excerpt">{post.excerpt}</p>
                      )}

                      <div className="blog-card__footer">
                        <Link
                          to={`/blog/${post.slug}`}
                          className="link-editorial"
                        >
                          Read More →
                        </Link>
                        <span className="blog-card__readtime">
                          {post.readingMinutes} min read
                        </span>
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>

              {hasMore && (
                <div
                  style={{
                    marginTop: '3.25rem',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Load More Articles ({posts.length - visiblePosts.length} remaining)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
