import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ROUTES } from '../../config/routes';
import { STUDIO_INFO } from '../../config/studio';
import BrandMark from '../ui/BrandMark';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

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
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link--active' : ''}`
              }
            >
              {route.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <Link to="/contact" className="header-cta">
            Enquire Now
          </Link>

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
          <span className="eyebrow">{STUDIO_INFO.location.city}</span>
          <span>{STUDIO_INFO.location.fullAddress}</span>
          <a href={STUDIO_INFO.contact.phoneHref}>
            {STUDIO_INFO.contact.phoneDisplay}
          </a>
        </div>
      </div>
    </header>
  );
}
