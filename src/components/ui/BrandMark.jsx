import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext.jsx';

export function MonogramCP({ size = 28, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      <text
        x="14.5"
        y="25.5"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontSize="16"
        fontWeight="400"
      >
        C
      </text>
      <text
        x="25.5"
        y="25.5"
        textAnchor="middle"
        fill="#c8b393"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontSize="16"
        fontStyle="italic"
        fontWeight="400"
      >
        P
      </text>
    </svg>
  );
}

export default function BrandMark({ showMonogram = false, asLink = true }) {
  const navigate = useNavigate();
  const { cms } = useSiteContent();
  const tapStateRef = useRef({ count: 0, timer: null });

  const handleHiddenAdminTap = (e) => {
    const state = tapStateRef.current;
    state.count += 1;

    if (state.timer) clearTimeout(state.timer);

    if (state.count >= 3) {
      e.preventDefault();
      state.count = 0;
      state.timer = null;
      navigate('/admin/login');
      return;
    }

    state.timer = setTimeout(() => {
      state.count = 0;
      state.timer = null;
    }, 900);
  };

  const branding = cms?.branding || {};
  const logoUrl = branding.logoUrl?.trim();

  const content = (
    <span className="brand-signature">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={branding.displayName || 'Chitrakala Production'}
          className="brand-logo-img"
        />
      ) : (
        <>
          {showMonogram && (
            <MonogramCP size={30} className="brand-signature__monogram" />
          )}
          <span className="brand-mark">
            <span className="brand-mark__title">
              {branding.brandTitle || 'CHITRAKALA'}
            </span>
            <span className="brand-mark__sub">
              {branding.brandSub || 'PRODUCTION'}
            </span>
          </span>
        </>
      )}
    </span>
  );

  if (!asLink) {
    return (
      <span onClick={handleHiddenAdminTap} style={{ display: 'inline-block' }}>
        {content}
      </span>
    );
  }

  return (
    <Link
      to="/"
      className="brand-link"
      aria-label="Chitrakala Production Home"
      onClick={handleHiddenAdminTap}
    >
      {content}
    </Link>
  );
}
