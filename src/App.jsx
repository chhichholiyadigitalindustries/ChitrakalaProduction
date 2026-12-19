import { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import RouteErrorBoundary from './components/ui/RouteErrorBoundary.jsx';
import RouteFallback from './components/ui/RouteFallback.jsx';
import { SiteContentProvider } from './context/SiteContentContext.jsx';
import { lazyWithRetry } from './lib/lazyRoute.js';
import HomePage from './pages/HomePage.jsx';

const AboutPage = lazyWithRetry(() => import('./pages/AboutPage.jsx'), ['/about']);
const DirectorPage = lazyWithRetry(
  () => import('./pages/DirectorPage.jsx'),
  ['/director']
);
const PortfolioPage = lazyWithRetry(
  () => import('./pages/PortfolioPage.jsx'),
  ['/portfolio']
);
const AlbumDetailPage = lazyWithRetry(() => import('./pages/AlbumDetailPage.jsx'));
const FilmsPage = lazyWithRetry(() => import('./pages/FilmsPage.jsx'), ['/films']);
const BlogPage = lazyWithRetry(() => import('./pages/BlogPage.jsx'), ['/blog']);
const BlogDetailPage = lazyWithRetry(() => import('./pages/BlogDetailPage.jsx'));
const ContactPage = lazyWithRetry(
  () => import('./pages/ContactPage.jsx'),
  ['/contact']
);
const NotFoundPage = lazyWithRetry(() => import('./pages/NotFoundPage.jsx'));
const AdminRoutesShell = lazyWithRetry(() =>
  import('./components/admin/AdminRoutesShell.jsx')
);

const routerBase =
  (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '') || '/';

export default function App() {
  return (
    <BrowserRouter basename={routerBase}>
      <SiteContentProvider>
        <Routes>
          {/* Public Studio Routes — Layout stays mounted so Header/Footer never flash */}
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/director" element={<DirectorPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/portfolio/:slug" element={<AlbumDetailPage />} />
            <Route path="/films" element={<FilmsPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Lazy Admin & Authentication Sub-App */}
          <Route
            path="/admin/*"
            element={
              <RouteErrorBoundary resetKey="admin-shell">
                <Suspense
                  fallback={
                    <RouteFallback label="Loading Studio Portal…" fullScreen />
                  }
                >
                  <AdminRoutesShell />
                </Suspense>
              </RouteErrorBoundary>
            }
          />
        </Routes>
      </SiteContentProvider>
    </BrowserRouter>
  );
}
