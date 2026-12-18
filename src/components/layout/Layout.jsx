import { Suspense, useEffect, useLayoutEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { normalizeWhatsappHref } from '../../config/cmsDefaults.js';
import { useSiteContent } from '../../context/SiteContentContext.jsx';
import { prefetchPublicRoutesIdle } from '../../lib/lazyRoute.js';
import Header from './Header';
import Footer from './Footer';
import EditorialCursor from '../ui/EditorialCursor';
import RouteErrorBoundary from '../ui/RouteErrorBoundary.jsx';
import RouteFallback from '../ui/RouteFallback.jsx';

export default function Layout() {
  const { pathname } = useLocation();
  const { cms } = useSiteContent();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    return prefetchPublicRoutesIdle();
  }, []);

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
      <main id="main-content" className="site-main">
        <RouteErrorBoundary resetKey={pathname}>
          <Suspense fallback={<RouteFallback />}>
            <div key={pathname} className="page-transition">
              <Outlet />
            </div>
          </Suspense>
        </RouteErrorBoundary>
      </main>
      <a
        href={normalizeWhatsappHref(cms?.contact?.whatsappNumber)}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-whatsapp"
        aria-label="Chat with Chitrakala Production on WhatsApp"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
        <span>WhatsApp</span>
      </a>
      <Footer />
    </div>
  );
}
