import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './components/admin/AdminLayout.jsx';
import { ToastProvider } from './components/admin/ToastContext.jsx';
import ProtectedAdminRoute from './components/auth/ProtectedAdminRoute.jsx';
import Layout from './components/layout/Layout.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import HomePage from './pages/HomePage.jsx';

const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage.jsx'));
const AlbumDetailPage = lazy(() => import('./pages/AlbumDetailPage.jsx'));
const FilmsPage = lazy(() => import('./pages/FilmsPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage.jsx'));
const ForgotPasswordPage = lazy(() =>
  import('./pages/admin/ForgotPasswordPage.jsx')
);
const ResetPasswordPage = lazy(() =>
  import('./pages/admin/ResetPasswordPage.jsx')
);

const AdminOverviewPage = lazy(() =>
  import('./pages/admin/AdminOverviewPage.jsx')
);
const AdminAlbumsPage = lazy(() =>
  import('./pages/admin/AdminAlbumsPage.jsx')
);
const AdminGalleryPage = lazy(() =>
  import('./pages/admin/AdminGalleryPage.jsx')
);
const AdminFilmsPage = lazy(() => import('./pages/admin/AdminFilmsPage.jsx'));
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage.jsx')
);
const AdminContentPage = lazy(() =>
  import('./pages/admin/AdminContentPage.jsx')
);
const AdminEnquiriesPage = lazy(() =>
  import('./pages/admin/AdminEnquiriesPage.jsx')
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage.jsx')
);

function RouteFallback() {
  return (
    <div
      className="section surface-obsidian"
      style={{
        minHeight: '60vh',
        display: 'grid',
        placeItems: 'center',
        paddingTop: 'var(--header-height)',
      }}
      aria-busy="true"
    >
      <span className="eyebrow">Loading…</span>
    </div>
  );
}

const routerBase =
  (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '') || '/';

export default function App() {
  return (
    <BrowserRouter basename={routerBase}>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              {/* Public Studio Routes */}
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/portfolio" element={<PortfolioPage />} />
                <Route path="/portfolio/:slug" element={<AlbumDetailPage />} />
                <Route path="/films" element={<FilmsPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Public Admin Auth Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin/forgot-password"
                element={<ForgotPasswordPage />}
              />
              <Route
                path="/admin/reset-password"
                element={<ResetPasswordPage />}
              />

              {/* Protected Admin Dashboard Routes */}
              <Route path="/admin" element={<ProtectedAdminRoute />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="albums" element={<AdminAlbumsPage />} />
                  <Route path="gallery" element={<AdminGalleryPage />} />
                  <Route path="films" element={<AdminFilmsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="content" element={<AdminContentPage />} />
                  <Route path="enquiries" element={<AdminEnquiriesPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                  <Route
                    path="*"
                    element={<Navigate to="/admin/dashboard" replace />}
                  />
                </Route>
                <Route
                  path="*"
                  element={<Navigate to="/admin/dashboard" replace />}
                />
              </Route>
            </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
