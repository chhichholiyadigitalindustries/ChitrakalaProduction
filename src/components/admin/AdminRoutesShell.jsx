import { Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import '../../styles/admin.css';
import { AuthProvider } from '../../context/AuthContext.jsx';
import { lazyWithRetry } from '../../lib/lazyRoute.js';
import ProtectedAdminRoute from '../auth/ProtectedAdminRoute.jsx';
import RouteErrorBoundary from '../ui/RouteErrorBoundary.jsx';
import RouteFallback from '../ui/RouteFallback.jsx';
import AdminLayout from './AdminLayout.jsx';
import { ToastProvider } from './ToastContext.jsx';

const AdminLoginPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminLoginPage.jsx')
);
const ForgotPasswordPage = lazyWithRetry(() =>
  import('../../pages/admin/ForgotPasswordPage.jsx')
);
const ResetPasswordPage = lazyWithRetry(() =>
  import('../../pages/admin/ResetPasswordPage.jsx')
);
const AdminOverviewPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminOverviewPage.jsx')
);
const AdminHomeEditorPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminHomeEditorPage.jsx')
);
const AdminAboutEditorPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminAboutEditorPage.jsx')
);
const AdminDirectorEditorPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminDirectorEditorPage.jsx')
);
const AdminAlbumsPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminAlbumsPage.jsx')
);
const AdminGalleryPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminGalleryPage.jsx')
);
const AdminFilmsPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminFilmsPage.jsx')
);
const AdminBlogPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminBlogPage.jsx')
);
const AdminServicesPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminServicesPage.jsx')
);
const AdminContactEditorPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminContactEditorPage.jsx')
);
const AdminCategoriesPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminCategoriesPage.jsx')
);
const AdminContentPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminContentPage.jsx')
);
const AdminEnquiriesPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminEnquiriesPage.jsx')
);
const AdminSettingsPage = lazyWithRetry(() =>
  import('../../pages/admin/AdminSettingsPage.jsx')
);

export default function AdminRoutesShell() {
  const { pathname } = useLocation();

  return (
    <AuthProvider>
      <ToastProvider>
        <RouteErrorBoundary resetKey={pathname}>
          <Suspense fallback={<RouteFallback label="Loading Studio Portal…" fullScreen />}>
            <Routes>
            <Route path="login" element={<AdminLoginPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />

            <Route element={<ProtectedAdminRoute />}>
              <Route
                index
                element={<Navigate to="/admin/dashboard" replace />}
              />
              <Route path="dashboard" element={<AdminLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="home" element={<AdminHomeEditorPage />} />
                <Route path="about" element={<AdminAboutEditorPage />} />
                <Route path="director" element={<AdminDirectorEditorPage />} />
                <Route path="albums" element={<AdminAlbumsPage />} />
                <Route path="gallery" element={<AdminGalleryPage />} />
                <Route path="films" element={<AdminFilmsPage />} />
                <Route path="blogs" element={<AdminBlogPage />} />
                <Route path="services" element={<AdminServicesPage />} />
                <Route path="contact" element={<AdminContactEditorPage />} />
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
        </RouteErrorBoundary>
      </ToastProvider>
    </AuthProvider>
  );
}
