import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { isSupabaseConfigured, supabase } from '../../lib/supabaseClient.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import BrandMark, { MonogramCP } from '../ui/BrandMark.jsx';

const SIDEBAR_ITEMS = [
  { path: '/admin/dashboard', label: 'Overview', code: '01', end: true },
  { path: '/admin/dashboard/home', label: 'Home Editor', code: '02' },
  { path: '/admin/dashboard/about', label: 'About Editor', code: '03' },
  { path: '/admin/dashboard/director', label: 'Director Profile', code: '04' },
  { path: '/admin/dashboard/albums', label: 'Wedding Albums', code: '05' },
  { path: '/admin/dashboard/gallery', label: 'Photo Gallery', code: '06' },
  { path: '/admin/dashboard/films', label: 'Films & Videos', code: '07' },
  { path: '/admin/dashboard/blogs', label: 'Blog Management', code: '08' },
  { path: '/admin/dashboard/services', label: 'Services', code: '09' },
  { path: '/admin/dashboard/contact', label: 'Contact Info', code: '10' },
  { path: '/admin/dashboard/settings', label: 'Website & SEO', code: '11' },
  { path: '/admin/dashboard/enquiries', label: 'Enquiries', code: '12' },
];

export default function AdminLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, adminProfile, signOut } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [newEnquiriesCount, setNewEnquiriesCount] = useState(0);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return undefined;
    let active = true;
    supabase
      .from('enquiries')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'new')
      .then(({ count }) => {
        if (active && typeof count === 'number') {
          setNewEnquiriesCount(count);
        }
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const currentItem =
    SIDEBAR_ITEMS.find((item) =>
      item.end ? pathname === item.path : pathname.startsWith(item.path)
    ) || SIDEBAR_ITEMS[0];

  const handleLogout = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    setConfirmLogout(false);
    navigate('/admin/login', { replace: true });
  };

  return (
    <div
      className={`admin-shell ${collapsed ? 'admin-shell--collapsed' : ''}`}
    >
      {mobileOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`admin-sidebar ${mobileOpen ? 'admin-sidebar--open' : ''}`}
        aria-label="Studio administration navigation"
      >
        <div>
          <div className="admin-sidebar__top">
            <Link to="/admin/dashboard" className="brand-link">
              <span className="brand-signature">
                <MonogramCP size={28} className="brand-signature__monogram" />
                <span className="brand-mark admin-sidebar__brand-text">
                  <span className="brand-mark__title" style={{ fontSize: '1.05rem' }}>
                    CHITRAKALA
                  </span>
                  <span className="brand-mark__sub">ADMIN STUDIO</span>
                </span>
              </span>
            </Link>

            <button
              type="button"
              className="admin-collapse-btn"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? '→' : '←'}
            </button>
          </div>

          <nav className="admin-nav">
            {SIDEBAR_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={Boolean(item.end)}
                className={({ isActive }) =>
                  `admin-nav__link ${isActive ? 'admin-nav__link--active' : ''}`
                }
              >
                <span className="admin-nav__code">{item.code}</span>
                <span className="admin-nav__label">{item.label}</span>
                {item.label === 'Enquiries' && newEnquiriesCount > 0 && (
                  <span className="admin-nav__badge">{newEnquiriesCount}</span>
                )}
              </NavLink>
            ))}

            <button
              type="button"
              className="admin-nav__link"
              onClick={() => setConfirmLogout(true)}
            >
              <span className="admin-nav__code">11</span>
              <span className="admin-nav__label">Logout</span>
            </button>
          </nav>
        </div>

        <div className="admin-sidebar__footer-meta" style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-dark)' }}>
          <Link to="/" className="footer-link" style={{ fontSize: '0.76rem' }}>
            ↗ View Public Website
          </Link>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="admin-mobile-trigger"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar navigation"
            >
              Menu
            </button>

            <nav className="admin-breadcrumb" aria-label="Breadcrumb">
              <Link to="/admin/dashboard">Admin</Link>
              <span>/</span>
              <span className="admin-breadcrumb__current">
                {currentItem.label}
              </span>
            </nav>
          </div>

          <div className="admin-topbar__right">
            <Link
              to="/admin/dashboard/enquiries"
              className="admin-notif-pill"
              aria-label={`${newEnquiriesCount} new enquiries`}
            >
              {newEnquiriesCount > 0 && <span className="admin-notif-dot" />}
              <span>
                {newEnquiriesCount} New{' '}
                {newEnquiriesCount === 1 ? 'Enquiry' : 'Enquiries'}
              </span>
            </Link>

            <div className="admin-profile-chip">
              <div>
                <div className="admin-profile-chip__email">
                  {adminProfile?.email || user?.email}
                </div>
                <div className="admin-profile-chip__role">
                  {adminProfile?.role || 'ADMIN'}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out of Studio Admin"
        message="You will be signed out of your active administrator session and returned to the login screen."
        confirmLabel="Sign Out"
        busy={signingOut}
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
