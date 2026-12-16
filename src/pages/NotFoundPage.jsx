import { Link } from 'react-router-dom';
import PageMeta from '../components/ui/PageMeta';

export default function NotFoundPage() {
  return (
    <>
      <PageMeta
        title="Page Not Found"
        description="The requested page on Chitrakala Production could not be found."
        robots="noindex, follow"
      />
      <section
        className="section surface-obsidian"
        style={{ paddingTop: 'calc(var(--header-height) + 5rem)' }}
      >
        <div className="container container--narrow" style={{ textAlign: 'center' }}>
          <span className="eyebrow">404</span>
          <h1 className="heading-xl" style={{ marginTop: '1rem' }}>
            This frame could not be <span className="italic-accent">found.</span>
          </h1>
          <p className="lead" style={{ marginTop: '1.25rem' }}>
            The page you requested is unavailable. Return to the main gallery.
          </p>
          <div style={{ marginTop: '2rem' }}>
            <Link to="/" className="btn btn--primary">
              Return Home
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
