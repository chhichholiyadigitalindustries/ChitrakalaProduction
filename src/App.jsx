import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import { SiteContentProvider } from './context/SiteContentContext.jsx';
import HomePage from './pages/HomePage.jsx';

const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage.jsx'));
const AlbumDetailPage = lazy(() => import('./pages/AlbumDetailPage.jsx'));
const FilmsPage = lazy(() => import('./pages/FilmsPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const AdminRoutesShell = lazy(() =>
  import('./components/admin/AdminRoutesShell.jsx')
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
      <SiteContentProvider>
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

            {/* Lazy Admin & Authentication Sub-App */}
            <Route path="/admin/*" element={<AdminRoutesShell />} />
          </Routes>
        </Suspense>
      </SiteContentProvider>
    </BrowserRouter>
  );
}
