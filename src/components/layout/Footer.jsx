import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../config/routes';
import { STUDIO_INFO } from '../../config/studio';
import BrandMark, { MonogramCP } from '../ui/BrandMark';

export default function Footer() {
  const year = new Date().getFullYear();
  const navigate = useNavigate();
  const holdTimerRef = useRef(null);

  const openHiddenAdmin = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    navigate('/admin/login');
  };

  const startHoldTimer = () => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(openHiddenAdmin, 1200);
  };

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <BrandMark showMonogram />
            <p
              className="font-serif"
              style={{
                marginTop: '1.15rem',
                fontStyle: 'italic',
                fontSize: '1.15rem',
                color: 'var(--accent-champagne)',
              }}
            >
              “{STUDIO_INFO.tagline}”
            </p>
            <p className="footer-brand__desc">
              Wedding photography and cinematography from{' '}
              {STUDIO_INFO.location.city}, {STUDIO_INFO.location.state} —
              shaped around honest feeling, detail, and quiet grace.
            </p>
          </div>

          <div>
            <h3 className="footer-col__label">Journal</h3>
            <ul className="footer-list">
              {ROUTES.map((route) => (
                <li key={route.path}>
                  <Link to={route.path} className="footer-link">
                    {route.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="footer-col__label">Offerings</h3>
            <ul className="footer-list">
              {STUDIO_INFO.services.slice(0, 6).map((service) => (
                <li key={service.id}>
                  <Link to="/portfolio" className="footer-link">
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="footer-col__label">Studio</h3>
            <address className="footer-address">
              <span>{STUDIO_INFO.location.fullAddress}</span>
              <a
                href={STUDIO_INFO.contact.googleMapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                Google Maps Directions ↗
              </a>
              <a
                href={STUDIO_INFO.contact.phoneHref}
                className="footer-link"
                style={{ color: 'var(--text-ivory)' }}
              >
                {STUDIO_INFO.contact.phoneDisplay}
              </a>
              <a
                href={STUDIO_INFO.contact.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
                style={{ color: 'var(--accent-champagne)' }}
              >
                WhatsApp Studio ↗
              </a>
              <a
                href={STUDIO_INFO.contact.referenceWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                Official Reference Profile ↗
              </a>
            </address>
          </div>
        </div>

        <div className="footer-bottom">
          <span
            onDoubleClick={openHiddenAdmin}
            onPointerDown={startHoldTimer}
            onPointerUp={clearHoldTimer}
            onPointerLeave={clearHoldTimer}
            onPointerCancel={clearHoldTimer}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
              userSelect: 'none',
            }}
          >
            <MonogramCP size={20} />
            <span>
              © {year} {STUDIO_INFO.displayName}
            </span>
          </span>
          <span>
            {STUDIO_INFO.location.city} · {STUDIO_INFO.location.state}
          </span>
        </div>
      </div>
    </footer>
  );
}
