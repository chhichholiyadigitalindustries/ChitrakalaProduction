import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import BrandMark from '../ui/BrandMark.jsx';
import PageMeta from '../ui/PageMeta.jsx';

export default function ProtectedAdminRoute({ children }) {
  const { status, sessionExpired } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <>
        <PageMeta
          title="Verifying Studio Session"
          description="Verifying Chitrakala Production administrator access."
          robots="noindex, nofollow"
        />
        <section className="admin-auth-shell surface-obsidian" aria-busy="true">
          <div className="admin-auth-card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <BrandMark showMonogram asLink={false} />
            </div>
            <span className="eyebrow" style={{ justifyContent: 'center' }}>
              Verifying Credentials
            </span>
            <p className="body-copy">
              Confirming active studio administrator session…
            </p>
          </div>
        </section>
      </>
    );
  }

  if (status === 'unauthenticated' || status === 'unconfigured') {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location, sessionExpired }}
      />
    );
  }

  if (status === 'unauthorized') {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location, unauthorized: true }}
      />
    );
  }

  return children || <Outlet />;
}
