import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import EditorialCursor from '../ui/EditorialCursor';

export default function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <EditorialCursor />
      <Header />
      <main id="main-content" key={pathname} className="site-main page-transition">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
