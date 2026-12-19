import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDashboardOverview } from '../../services/admin/adminDashboardService.js';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const res = await fetchDashboardOverview();
    setData(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const stats = data?.stats || {
    totalAlbums: 0,
    publishedAlbums: 0,
    draftAlbums: 0,
    totalPhotos: 0,
    publishedFilms: 0,
    totalEnquiries: 0,
    newEnquiries: 0,
  };

  return (
    <>
      <PageMeta
        title="Dashboard Overview"
        description="Chitrakala Production studio administration overview."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Overview</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Studio Archive &amp; Enquiries
          </h1>
        </div>
        <div className="admin-row-actions">
          <Link to="/admin/dashboard/albums" className="btn btn--primary">
            Manage Albums
          </Link>
          <Link to="/admin/dashboard/enquiries" className="btn">
            View Enquiries
          </Link>
        </div>
      </div>

      {data && !data.configured && (
        <div className="form-status" role="status">
          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem' }}>
            Supabase Not Connected Yet
          </strong>
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            All counts below reflect genuine zero states because{' '}
            <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> are not configured in{' '}
            <code>.env.local</code> yet.
          </p>
        </div>
      )}

      {data?.error && (
        <div className="form-status" role="alert">
          <p className="body-copy" style={{ color: 'var(--text-ivory)' }}>
            Database error: {data.error}
          </p>
          <button type="button" className="btn" onClick={loadOverview}>
            Retry
          </button>
        </div>
      )}

      {/* Live Database Metrics */}
      <div className="admin-stats-grid" aria-busy={loading}>
        {[
          { label: 'Total Albums', value: stats.totalAlbums ?? (stats.publishedAlbums + stats.draftAlbums) },
          { label: 'Published Albums', value: stats.publishedAlbums },
          { label: 'Draft Albums', value: stats.draftAlbums },
          { label: 'Total Images', value: stats.totalPhotos },
          { label: 'Published Films', value: stats.publishedFilms },
          { label: 'Total Enquiries', value: stats.totalEnquiries },
          { label: 'New Enquiries', value: stats.newEnquiries },
        ].map((item) => (
          <div key={item.label} className="admin-stat-card">
            <span className="admin-stat-card__label">{item.label}</span>
            <span className="admin-stat-card__value">
              {loading ? '—' : item.value}
            </span>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="admin-panel">
        <div className="admin-panel__head">
          <h2 className="heading-md">Quick Actions</h2>
        </div>
        <div className="admin-row-actions">
          <Link to="/admin/dashboard/gallery" className="btn btn--primary">
            + Upload Category Photos
          </Link>
          <Link to="/admin/dashboard/albums" className="btn">
            + Create Wedding Album
          </Link>
          <Link to="/admin/dashboard/films" className="btn">
            + Add Wedding Film
          </Link>
          <Link to="/admin/dashboard/blogs" className="btn">
            + Write Blog Article
          </Link>
          <Link to="/admin/dashboard/categories" className="btn">
            Manage Categories
          </Link>
          <Link to="/admin/dashboard/content" className="btn">
            Edit Website Content
          </Link>
        </div>
      </div>

      <div className="admin-panels-two">
        {/* Recent Wedding Albums */}
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2 className="heading-md">Recent Wedding Albums</h2>
            <Link to="/admin/dashboard/albums" className="link-editorial">
              All Albums →
            </Link>
          </div>
          {loading ? (
            <div className="editorial-skeleton" style={{ height: '140px' }} />
          ) : (data?.recentAlbums || []).length === 0 ? (
            <div className="admin-empty-state">
              <p className="body-copy">No wedding albums recorded yet.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {data.recentAlbums.map((album) => (
                <div
                  key={album.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid var(--border-dark)',
                  }}
                >
                  <div>
                    <strong style={{ fontWeight: 500 }}>{album.title}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                      {album.category}
                    </div>
                  </div>
                  <span
                    className={`admin-badge ${
                      album.is_published ? 'admin-badge--published' : ''
                    }`}
                  >
                    {album.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Latest Enquiries */}
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2 className="heading-md">Latest Enquiries</h2>
            <Link to="/admin/dashboard/enquiries" className="link-editorial">
              Open Inbox →
            </Link>
          </div>
          {loading ? (
            <div className="editorial-skeleton" style={{ height: '140px' }} />
          ) : (data?.recentEnquiries || []).length === 0 ? (
            <div className="admin-empty-state">
              <p className="body-copy">No client enquiries received yet.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {data.recentEnquiries.map((enq) => (
                <div
                  key={enq.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid var(--border-dark)',
                  }}
                >
                  <div>
                    <strong style={{ fontWeight: 500 }}>
                      {enq.customer_name || enq.name}
                    </strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                      {enq.event_type || enq.event_date || 'Studio Enquiry'} · {enq.phone}
                    </div>
                  </div>
                  <span className="admin-badge admin-badge--gold">
                    {enq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recently Uploaded Photos */}
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2 className="heading-md">Recently Uploaded Photos</h2>
            <Link to="/admin/dashboard/gallery" className="link-editorial">
              Photo Gallery →
            </Link>
          </div>
          {loading ? (
            <div className="editorial-skeleton" style={{ height: '140px' }} />
          ) : (data?.recentPhotos || []).length === 0 ? (
            <div className="admin-empty-state">
              <p className="body-copy">No photographs uploaded yet.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem' }}>
              {data.recentPhotos.map((photo) => (
                <div key={photo.id} className="admin-media-card__img-wrap">
                  <img
                    src={photo.resolvedUrl || photo.image_url}
                    alt={photo.image_alt || photo.image_title || 'Studio photograph'}
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recently Added Films */}
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2 className="heading-md">Recently Added Films</h2>
            <Link to="/admin/dashboard/films" className="link-editorial">
              Wedding Films →
            </Link>
          </div>
          {loading ? (
            <div className="editorial-skeleton" style={{ height: '140px' }} />
          ) : (data?.recentFilms || []).length === 0 ? (
            <div className="admin-empty-state">
              <p className="body-copy">No wedding films added yet.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {data.recentFilms.map((film) => (
                <div
                  key={film.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid var(--border-dark)',
                  }}
                >
                  <div>
                    <strong style={{ fontWeight: 500 }}>{film.title}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                      {film.category}
                    </div>
                  </div>
                  <span
                    className={`admin-badge ${
                      film.is_published ? 'admin-badge--published' : ''
                    }`}
                  >
                    {film.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
