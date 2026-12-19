import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { normalizeTelHref } from '../../config/cmsDefaults.js';
import { ROUTES } from '../../config/routes';
import { useSiteContent } from '../../context/SiteContentContext.jsx';
import { prefetchRoute } from '../../lib/lazyRoute.js';
import BrandMark from '../ui/BrandMark';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { cms } = useSiteContent();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  if (cms?.layout?.showHeader === false) {
    return null;
  }

  const showCta = cms?.layout?.showHeaderCta !== false;
  const ctaLabel = cms?.layout?.headerCtaLabel || 'Enquire Now';
  const contact = cms?.contact || {};

  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
      <div className="container site-header__inner">
        <BrandMark />

        <nav className="nav-desktop" aria-label="Primary navigation">
          {ROUTES.map((route) => (
            <NavLink
              key={route.path}
              to={route.path}
              end={route.path === '/'}
              onMouseEnter={() => prefetchRoute(route.path)}
              onFocus={() => prefetchRoute(route.path)}
              onTouchStart={() => prefetchRoute(route.path)}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link--active' : ''}`
              }
            >
              {route.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          {showCta && (
            <Link
              to="/contact"
              className="header-cta"
              onMouseEnter={() => prefetchRoute('/contact')}
              onFocus={() => prefetchRoute('/contact')}
              onTouchStart={() => prefetchRoute('/contact')}
            >
              {ctaLabel}
            </Link>
          )}

          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span>{menuOpen ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </div>

      <div
        id="mobile-navigation"
        className={`nav-drawer ${menuOpen ? 'nav-drawer--open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <nav className="nav-drawer__links" aria-label="Mobile navigation">
          {ROUTES.map((route, idx) => (
            <NavLink
              key={route.path}
              to={route.path}
              end={route.path === '/'}
              tabIndex={menuOpen ? 0 : -1}
              onMouseEnter={() => prefetchRoute(route.path)}
              onFocus={() => prefetchRoute(route.path)}
              onTouchStart={() => prefetchRoute(route.path)}
              className={({ isActive }) =>
                `nav-drawer__link ${isActive ? 'nav-drawer__link--active' : ''}`
              }
            >
              <span>{route.label}</span>
              <span className="nav-drawer__index">
                {String(idx + 1).padStart(2, '0')}
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="nav-drawer__meta">
          <span className="eyebrow">{contact.city || 'Charkhi Dadri'}</span>
          <span>{contact.address}</span>
          <a
            href={normalizeTelHref(contact.phone)}
            className="phone-number"
            style={{ fontSize: '0.95rem', color: 'var(--text-ivory)' }}
          >
            {contact.phone}
          </a>
        </div>
      </div>
    </header>
  );
}
