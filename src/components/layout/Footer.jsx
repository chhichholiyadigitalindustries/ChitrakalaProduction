import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  normalizeTelHref,
  normalizeWhatsappHref,
} from '../../config/cmsDefaults.js';
import { ROUTES } from '../../config/routes';
import { SERVICES_SEO } from '../../config/seoContent.js';
import { STUDIO_INFO } from '../../config/studio';
import { useSiteContent } from '../../context/SiteContentContext.jsx';
import { prefetchRoute } from '../../lib/lazyRoute.js';
import BrandMark, { MonogramCP } from '../ui/BrandMark';

export default function Footer() {
  const year = new Date().getFullYear();
  const navigate = useNavigate();
  const holdTimerRef = useRef(null);
  const { cms } = useSiteContent();

  if (cms?.layout?.showFooter === false) {
    return null;
  }

  const branding = cms?.branding || {};
  const contact = cms?.contact || {};
  const showOfferings = cms?.layout?.showFooterOfferings !== false;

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
              “{branding.tagline || STUDIO_INFO.tagline}”
            </p>
            <p className="footer-brand__desc">
              {branding.footerDescription}
            </p>
          </div>

          <div>
            <h3 className="footer-col__label">Journal</h3>
            <ul className="footer-list">
              {ROUTES.map((route) => (
                <li key={route.path}>
                  <Link
                    to={route.path}
                    className="footer-link"
                    onMouseEnter={() => prefetchRoute(route.path)}
                    onFocus={() => prefetchRoute(route.path)}
                  >
                    {route.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/services"
                  className="footer-link"
                  onMouseEnter={() => prefetchRoute('/services')}
                  onFocus={() => prefetchRoute('/services')}
                >
                  All Services
                </Link>
              </li>
              <li>
                <Link
                  to="/areas-we-serve"
                  className="footer-link"
                  onMouseEnter={() => prefetchRoute('/areas-we-serve')}
                  onFocus={() => prefetchRoute('/areas-we-serve')}
                >
                  Haryana Areas
                </Link>
              </li>
            </ul>
          </div>

          {showOfferings && (
            <div>
              <h3 className="footer-col__label">Offerings</h3>
              <ul className="footer-list">
                {SERVICES_SEO.slice(0, 6).map((service) => (
                  <li key={service.slug}>
                    <Link
                      to={`/services/${service.slug}`}
                      className="footer-link"
                    >
                      {service.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/photography-in-charkhi-dadri" className="footer-link">
                    Charkhi Dadri Studio
                  </Link>
                </li>
              </ul>
            </div>
          )}

          <div>
            <h3 className="footer-col__label">Studio</h3>
            <address className="footer-address">
              <span>{contact.address || STUDIO_INFO.location.fullAddress}</span>
              {contact.openingHours && <span>{contact.openingHours}</span>}
              {contact.mapsUrl && (
                <a
                  href={contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                >
                  Google Maps Directions ↗
                </a>
              )}
              <a
                href={normalizeTelHref(contact.phone)}
                className="footer-link phone-number"
                style={{ fontSize: '0.95rem', color: 'var(--text-ivory)' }}
              >
                {contact.phone || STUDIO_INFO.contact.phoneDisplay}
              </a>
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="footer-link">
                  {contact.email}
                </a>
              )}
              <a
                href={normalizeWhatsappHref(contact.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
                style={{ color: 'var(--accent-champagne)' }}
              >
                WhatsApp Studio ↗
              </a>
              {contact.instagram && (
                <a
                  href={contact.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                >
                  Instagram · @chitrakala__production ↗
                </a>
              )}
              {contact.youtube && (
                <a
                  href={contact.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                >
                  YouTube ↗
                </a>
              )}
              {contact.referenceWebsite && (
                <a
                  href={contact.referenceWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                >
                  Official Reference Profile ↗
                </a>
              )}
            </address>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom__legal">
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
                {branding.copyrightText?.trim() ||
                  `© ${year} ${branding.displayName || STUDIO_INFO.displayName}`}
              </span>
            </span>

            <div className="footer-credit">
              <span className="footer-credit__line">
                Powered by{' '}
                <a
                  href="https://chhichholiyadigitalindustries.github.io/chhichholiyadigitalindustries/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-credit__link"
                >
                  CDI
                </a>
              </span>
              <span className="footer-credit__company">
                CHHICHHOLIYA DIGITAL INDUSTRIES
              </span>
            </div>
          </div>

          <span className="footer-bottom__location">
            {contact.city || STUDIO_INFO.location.city} ·{' '}
            {contact.state || STUDIO_INFO.location.state}
          </span>
        </div>
      </div>
    </footer>
  );
}
