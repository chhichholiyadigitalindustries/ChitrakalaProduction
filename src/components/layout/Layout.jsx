import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext.jsx';
import Header from './Header';
import Footer from './Footer';
import EditorialCursor from '../ui/EditorialCursor';

export default function Layout() {
  const { pathname } = useLocation();
  const { cms } = useSiteContent();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  const announcement = cms?.announcement;

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {cms?.isPreviewMode && (
        <div className="cms-preview-banner" role="status">
          <span>Admin Draft Preview Mode — Unpublished Changes Visible Only to You</span>
          <Link to="/admin/dashboard" style={{ textDecoration: 'underline' }}>
            Return to Admin
          </Link>
        </div>
      )}

      {announcement?.enabled && announcement?.text?.trim() && (
        <div className="site-announcement" role="region" aria-label="Studio announcement">
          <span>{announcement.text}</span>
          {announcement.ctaLabel && (
            <Link to={announcement.ctaHref || '/contact'} className="site-announcement__cta">
              {announcement.ctaLabel}
            </Link>
          )}
        </div>
      )}

      <EditorialCursor />
      <Header />
      <main id="main-content" key={pathname} className="site-main page-transition">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
