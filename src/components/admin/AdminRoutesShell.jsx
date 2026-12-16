import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import '../../styles/admin.css';
import { AuthProvider } from '../../context/AuthContext.jsx';
import ProtectedAdminRoute from '../auth/ProtectedAdminRoute.jsx';
import AdminLayout from './AdminLayout.jsx';
import { ToastProvider } from './ToastContext.jsx';

const AdminLoginPage = lazy(() =>
  import('../../pages/admin/AdminLoginPage.jsx')
);
const ForgotPasswordPage = lazy(() =>
  import('../../pages/admin/ForgotPasswordPage.jsx')
);
const ResetPasswordPage = lazy(() =>
  import('../../pages/admin/ResetPasswordPage.jsx')
);
const AdminOverviewPage = lazy(() =>
  import('../../pages/admin/AdminOverviewPage.jsx')
);
const AdminHomeEditorPage = lazy(() =>
  import('../../pages/admin/AdminHomeEditorPage.jsx')
);
const AdminAboutEditorPage = lazy(() =>
  import('../../pages/admin/AdminAboutEditorPage.jsx')
);
const AdminAlbumsPage = lazy(() =>
  import('../../pages/admin/AdminAlbumsPage.jsx')
);
const AdminGalleryPage = lazy(() =>
  import('../../pages/admin/AdminGalleryPage.jsx')
);
const AdminFilmsPage = lazy(() =>
  import('../../pages/admin/AdminFilmsPage.jsx')
);
const AdminServicesPage = lazy(() =>
  import('../../pages/admin/AdminServicesPage.jsx')
);
const AdminContactEditorPage = lazy(() =>
  import('../../pages/admin/AdminContactEditorPage.jsx')
);
const AdminCategoriesPage = lazy(() =>
  import('../../pages/admin/AdminCategoriesPage.jsx')
);
const AdminContentPage = lazy(() =>
  import('../../pages/admin/AdminContentPage.jsx')
);
const AdminEnquiriesPage = lazy(() =>
  import('../../pages/admin/AdminEnquiriesPage.jsx')
);
const AdminSettingsPage = lazy(() =>
  import('../../pages/admin/AdminSettingsPage.jsx')
);

function AdminFallback() {
  return (
    <div
      className="section surface-obsidian"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
      }}
      aria-busy="true"
    >
      <span className="eyebrow">Loading Studio Portal…</span>
    </div>
  );
}

export default function AdminRoutesShell() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Suspense fallback={<AdminFallback />}>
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
                <Route path="albums" element={<AdminAlbumsPage />} />
                <Route path="gallery" element={<AdminGalleryPage />} />
                <Route path="films" element={<AdminFilmsPage />} />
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
      </ToastProvider>
    </AuthProvider>
  );
}
