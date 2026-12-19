import { Link } from 'react-router-dom';
import {
  normalizeTelHref,
  normalizeWhatsappHref,
} from '../config/cmsDefaults.js';
import { publicAsset } from '../config/seo.js';
import {
  HARYANA_CORE_CITIES,
  SERVICES_SEO,
} from '../config/seoContent.js';
import { STUDIO_INFO } from '../config/studio.js';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import EditorialFrame from '../components/media/EditorialFrame';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';
import SectionHeader from '../components/ui/SectionHeader';

export default function ServicesIndexPage() {
  const { cms } = useSiteContent();
  const contact = cms?.contact || {};

  return (
    <>
      <PageMeta
        title="Photography Services in Charkhi Dadri & Haryana"
        description="Explore 11 dedicated photography services by Chitrakala Production across Charkhi Dadri and Haryana — wedding, pre-wedding, ring ceremony, fashion, event, portrait, product, maternity, baby, birthday, and food photography."
        keywords="Photography Services in Haryana, Photography Studio in Haryana, Best Photographer in Haryana, Wedding Photography in Haryana"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Services', path: '/services' },
        ]}
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">Studio Capabilities · Haryana</span>
            <h1 className="heading-hero">
              Photography Services Across{' '}
              <span className="italic-accent">Haryana.</span>
            </h1>
            <p className="lead">
              From intimate courtyard weddings in Charkhi Dadri to portrait,
              family, event, and commercial brand commissions across Haryana —
              every assignment is photographed by one dedicated studio crew.
            </p>
          </div>
        </div>
      </section>

      <section className="section surface-charcoal">
        <div className="container">
          <Reveal>
            <SectionHeader
              eyebrow="11 Specializations"
              title="Dedicated service"
              italicWord="guides"
              description="Open any specialization below to read how we light, plan, and photograph each type of shoot across Charkhi Dadri and surrounding districts."
            />
          </Reveal>

          <div className="seo-service-grid" style={{ marginTop: '3rem' }}>
            {SERVICES_SEO.map((service, idx) => (
              <Reveal
                key={service.slug}
                delay={Math.min((idx % 3) * 65, 195)}
                variant="soft"
              >
                <article className="seo-service-card">
                  <Link
                    to={`/services/${service.slug}`}
                    className="seo-service-card__media"
                    data-cursor="Guide"
                  >
                    <EditorialFrame
                      src={publicAsset(service.coverImage)}
                      alt={service.coverAlt}
                      aspectRatio="3/2"
                      eager={idx < 3}
                      sizes="(max-width: 767px) 92vw, (max-width: 1120px) 46vw, 30vw"
                    />
                  </Link>
                  <span className="eyebrow">{service.eyebrow}</span>
                  <h2 className="heading-md">{service.title}</h2>
                  <p className="body-copy">{service.lead}</p>
                  <div className="seo-service-card__actions">
                    <Link
                      to={`/services/${service.slug}`}
                      className="link-editorial"
                    >
                      Explore {service.title} →
                    </Link>
                    <Link
                      to={`/portfolio?category=${encodeURIComponent(service.portfolioCategory)}`}
                      className="link-editorial"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      View Gallery
                    </Link>
                  </div>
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
              <span className="eyebrow">Haryana Coverage</span>
              <h2 className="heading-lg" style={{ marginTop: '0.75rem' }}>
                One Studio in Charkhi Dadri, Accepting Bookings Across Haryana
              </h2>
              <p className="body-copy" style={{ marginTop: '1rem' }}>
                Our single physical studio operates from{' '}
                {contact.address || STUDIO_INFO.location.fullAddress}. Our team
                travels on confirmed bookings across {HARYANA_CORE_CITIES.join(', ')}.
              </p>
              <div className="seo-inline-links" style={{ marginTop: '1.5rem' }}>
                <Link to="/areas-we-serve" className="btn btn--dark">
                  View Haryana Service Areas →
                </Link>
                <Link to="/contact" className="btn">
                  Request Availability
                </Link>
              </div>
            </div>

            <div className="seo-direct-card">
              <span className="eyebrow">Direct Studio Enquiry</span>
              <p className="body-copy">
                Speak directly with Sanjay and the Chitrakala Production team to
                discuss shoot dates, travel, and deliverables.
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
                <Link to="/blog" className="link-editorial">
                  Read Photography Journal →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
