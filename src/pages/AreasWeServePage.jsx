import { Link } from 'react-router-dom';
import {
  normalizeTelHref,
  normalizeWhatsappHref,
} from '../config/cmsDefaults.js';
import {
  HARYANA_CORE_CITIES,
  HARYANA_REGIONAL_CORRIDORS,
  LOCATION_PAGES_SEO,
  SERVICES_SEO,
} from '../config/seoContent.js';
import { STUDIO_INFO } from '../config/studio.js';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import SectionHeader from '../components/ui/SectionHeader';

export default function AreasWeServePage() {
  const { cms } = useSiteContent();
  const contact = cms?.contact || {};

  return (
    <>
      <PageMeta
        title="Photography Services Across Haryana — Areas We Serve"
        description="Chitrakala Production operates from Paras Wali Gali, Charkhi Dadri and travels on confirmed assignments across Bhiwani, Rohtak, Jhajjar, Hisar, Jind, Mahendragarh, Rewari, Gurugram, Faridabad, Sonipat, Panipat, Karnal, and Ambala."
        keywords="Photography Studio in Haryana, Best Photographer in Haryana, Wedding Photographer in Haryana, Professional Photography Studio Haryana"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Areas We Serve', path: '/areas-we-serve' },
        ]}
        service={{
          name: 'Haryana-Wide Wedding & Commercial Photography',
          serviceType: 'Photography Services',
          description:
            'Travel-ready photography and cinematic film coverage originating from Charkhi Dadri and serving Haryana and Delhi NCR.',
          areasServed: HARYANA_CORE_CITIES,
        }}
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <nav className="blog-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Areas We Serve</span>
          </nav>

          <div className="page-hero__inner">
            <span className="eyebrow">Haryana Coverage · Studio Travel Guide</span>
            <h1 className="heading-hero">
              One Studio in Charkhi Dadri, Serving{' '}
              <span className="italic-accent">All of Haryana.</span>
            </h1>
            <p className="lead">
              Chitrakala Production is headquartered solely at{' '}
              {contact.address || STUDIO_INFO.location.fullAddress}. We do not
              operate disconnected satellite offices — our Charkhi Dadri team
              travels on confirmed assignment across Haryana so every client
              works directly with Sanjay and our core unit.
            </p>
          </div>
        </div>
      </section>

      <section className="section surface-charcoal">
        <div className="container">
          <Reveal>
            <SectionHeader
              eyebrow="Regional Guides"
              title="Detailed city"
              italicWord="coverage"
              description="Dedicated location guides for Charkhi Dadri and neighbouring Haryana wedding belts where our crew travels most frequently."
            />
          </Reveal>

          <div className="seo-service-grid" style={{ marginTop: '2.75rem' }}>
            {LOCATION_PAGES_SEO.map((loc, idx) => (
              <Reveal key={loc.slug} delay={idx * 65} variant="soft">
                <article className="seo-service-card">
                  <span className="eyebrow">{loc.eyebrow}</span>
                  <h2 className="heading-md">{loc.cityName}</h2>
                  <p className="body-copy">{loc.lead}</p>
                  <p className="seo-note-muted">{loc.travelNote}</p>
                  <div className="seo-service-card__actions">
                    <Link to={`/${loc.slug}`} className="link-editorial">
                      Photography in {loc.cityName} →
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section surface-obsidian">
        <div className="container">
          <Reveal>
            <SectionHeader
              eyebrow="Haryana Corridors"
              title="How bookings travel across"
              italicWord="the state"
              description="Honest transit logistics across Western, Central, Southern, and NCR Haryana — covering all 14 key cities cleanly without hidden subcontractors."
            />
          </Reveal>

          <div className="pillars-grid pillars-grid--two" style={{ marginTop: '2.75rem' }}>
            {HARYANA_REGIONAL_CORRIDORS.map((corridor, idx) => (
              <Reveal key={corridor.id} delay={idx * 65} variant="soft">
                <article className="pillar-card">
                  <span className="eyebrow">{corridor.region}</span>
                  <h3 className="heading-md" style={{ marginTop: '0.4rem' }}>
                    {corridor.towns.join(' · ')}
                  </h3>
                  <p className="seo-note-muted">{corridor.distanceNote}</p>
                  <p className="body-copy">{corridor.summary}</p>
                  {corridor.dedicatedSlugs.length > 0 && (
                    <div className="seo-inline-links" style={{ marginTop: '0.75rem' }}>
                      {corridor.dedicatedSlugs.map((link) => (
                        <Link key={link.to} to={link.to} className="link-editorial">
                          {link.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section surface-ivory">
        <div className="container">
          <div className="seo-banner-split">
            <div>
              <span className="eyebrow">All 11 Disciplines Available Across Haryana</span>
              <h2 className="heading-lg" style={{ marginTop: '0.6rem' }}>
                Book Wedding, Family or Commercial Coverage
              </h2>
              <div className="seo-chip-links" style={{ marginTop: '1.25rem' }}>
                {SERVICES_SEO.map((svc) => (
                  <Link
                    key={svc.slug}
                    to={`/services/${svc.slug}`}
                    className="seo-chip-link"
                  >
                    {svc.title}
                  </Link>
                ))}
              </div>
            </div>

            <div className="seo-direct-card">
              <span className="eyebrow">Confirm Your Haryana Dates</span>
              <p className="body-copy">
                Share your celebration town, venue, and dates so we can reserve
                the Charkhi Dadri crew cleanly.
              </p>
              <a
                href={normalizeTelHref(contact.phone)}
                className="phone-number seo-direct-phone"
              >
                {contact.phone || STUDIO_INFO.contact.phoneDisplay}
              </a>
              <div className="seo-inline-links">
                <a
                  href={normalizeWhatsappHref(contact.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--whatsapp"
                >
                  WhatsApp Studio
                </a>
                <Link to="/contact" className="btn btn--primary">
                  Open Enquiry Form
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
