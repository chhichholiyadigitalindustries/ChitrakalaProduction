import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  normalizeTelHref,
  normalizeWhatsappHref,
} from '../config/cmsDefaults.js';
import { LOCATION_PAGES_SEO } from '../config/seoContent.js';
import { STUDIO_INFO } from '../config/studio';
import { useSiteContent } from '../context/SiteContentContext.jsx';
import { submitEnquiry } from '../services/enquiryService';
import PageMeta from '../components/ui/PageMeta';
import Reveal from '../components/ui/Reveal';

const EVENT_TYPES = [
  'Wedding Photography & Film',
  'Pre-Wedding Photography',
  'Engagement / Ring Ceremony',
  'Bridal & Groom Portraits',
  'Baby & Family Photography',
  'Post-Wedding Session',
  'Traditional Photo & Video',
  'Aerial Coverage',
];

const INITIAL_FORM = {
  fullName: '',
  phone: '',
  email: '',
  eventType: EVENT_TYPES[0],
  eventDate: '',
  eventLocation: '',
  message: '',
  website: '', // Honeypot anti-spam field
};

export default function ContactPage() {
  const { cms } = useSiteContent();
  const contact = cms?.contact || {};
  const branding = cms?.branding || {};
  const formStartedAtRef = useRef(Date.now());
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [notConfiguredNotice, setNotConfiguredNotice] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (submitError) setSubmitError(null);
    if (notConfiguredNotice) setNotConfiguredNotice(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setNotConfiguredNotice(null);

    const result = await submitEnquiry(form, {
      startedAt: formStartedAtRef.current,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrors(result.errors || {});
      setSubmission(null);
      if (result.notConfigured) {
        setNotConfiguredNotice(result);
      } else if (result.error) {
        setSubmitError(result.error);
      }
      return;
    }

    setErrors({});
    setSubmitError(null);
    setNotConfiguredNotice(null);
    setSubmission(result);
    setForm(INITIAL_FORM);
    formStartedAtRef.current = Date.now();
  };

  return (
    <>
      <PageMeta
        pageKey="contact"
        title="Contact & Booking — Wedding Photographer in Charkhi Dadri"
        description="Contact Chitrakala Production at Paras Wali Gali, Charkhi Dadri, Haryana 127306 or call +91 9812362098 for wedding photography and cinematography across Bhiwani, Rohtak, Hisar, Jhajjar, and Delhi NCR."
      />

      <section className="page-hero surface-obsidian">
        <div className="container">
          <div className="page-hero__inner">
            <span className="eyebrow">
              {contact.heroEyebrow || 'Chapter IV · Contact'}
            </span>
            <h1 className="heading-hero">
              {contact.heroTitle || 'Begin with a quiet'}{' '}
              {contact.heroItalic && (
                <span className="italic-accent">{contact.heroItalic}</span>
              )}
            </h1>
            <p className="lead">{contact.heroDescription}</p>
          </div>
        </div>
      </section>

      <section className="section surface-obsidian">
        <div className="container">
          <div className="contact-layout">
            <Reveal>
              <div className="contact-details">
                <div>
                  <span className="eyebrow">Studio Details</span>
                  <h2 className="heading-lg" style={{ marginTop: '0.85rem' }}>
                    {branding.displayName?.toUpperCase() || STUDIO_INFO.name}
                  </h2>
                  <p className="body-copy" style={{ marginTop: '0.55rem' }}>
                    {STUDIO_INFO.extendedCategory}
                  </p>
                </div>

                <div className="contact-block">
                  <span className="contact-block__label">Studio Address</span>
                  <p className="body-copy" style={{ color: 'var(--text-ivory)' }}>
                    {contact.address || STUDIO_INFO.location.fullAddress}
                  </p>
                  {contact.openingHours && (
                    <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                      Hours: {contact.openingHours}
                    </p>
                  )}
                  {contact.mapsUrl && (
                    <div style={{ marginTop: '0.35rem' }}>
                      <a
                        href={contact.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-editorial"
                      >
                        Get Directions on Google Maps ↗
                      </a>
                    </div>
                  )}
                </div>

                <div className="contact-block">
                  <span className="contact-block__label">Telephone</span>
                  <a
                    href={normalizeTelHref(contact.phone)}
                    className="phone-number"
                    style={{ fontSize: '1.125rem', color: 'var(--text-ivory)' }}
                  >
                    {contact.phone || STUDIO_INFO.contact.phoneDisplay}
                  </a>
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="body-copy"
                      style={{ color: 'var(--accent-champagne)' }}
                    >
                      {contact.email}
                    </a>
                  )}
                  <p className="body-copy" style={{ fontSize: '0.88rem' }}>
                    For date availability, coverage discussions, and studio
                    visits.
                  </p>
                </div>

                <div className="contact-block">
                  <span className="contact-block__label">WhatsApp</span>
                  <div style={{ marginTop: '0.4rem' }}>
                    <a
                      href={normalizeWhatsappHref(contact.whatsappNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--whatsapp"
                    >
                      Write on WhatsApp ↗
                    </a>
                  </div>
                </div>

                <div className="contact-block">
                  <span className="contact-block__label">Service Regions</span>
                  <p className="body-copy" style={{ fontSize: '0.9rem' }}>
                    {contact.serviceAreas || STUDIO_INFO.serviceAreas.join(' · ')}
                  </p>
                  <div className="seo-inline-links" style={{ marginTop: '0.45rem' }}>
                    <Link to="/areas-we-serve" className="link-editorial">
                      Haryana Travel &amp; City Coverage →
                    </Link>
                    {LOCATION_PAGES_SEO.map((loc) => (
                      <Link
                        key={loc.slug}
                        to={`/${loc.slug}`}
                        className="link-editorial"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {loc.cityName}
                      </Link>
                    ))}
                  </div>
                </div>

                {(contact.instagram ||
                  contact.youtube ||
                  contact.facebook ||
                  contact.referenceWebsite) && (
                  <div className="contact-block">
                    <span className="contact-block__label">
                      Social &amp; Studio Links
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '1rem 1.5rem',
                        marginTop: '0.25rem',
                      }}
                    >
                      {contact.instagram && (
                        <a
                          href={contact.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-editorial"
                        >
                          Instagram · @chitrakala__production ↗
                        </a>
                      )}
                      {contact.youtube && (
                        <a
                          href={contact.youtube}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-editorial"
                        >
                          YouTube ↗
                        </a>
                      )}
                      {contact.facebook && (
                        <a
                          href={contact.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-editorial"
                        >
                          Facebook ↗
                        </a>
                      )}
                      {contact.referenceWebsite && (
                        <a
                          href={contact.referenceWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-editorial"
                        >
                          Official Reference ↗
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Reveal>

            <Reveal delay={100} variant="soft">
              <form
                className="contact-form"
                onSubmit={handleSubmit}
                noValidate
                aria-label="Booking enquiry form"
              >
                <div>
                  <span className="eyebrow">Booking Enquiry</span>
                  <h2 className="heading-md" style={{ marginTop: '0.65rem' }}>
                    {contact.formHeading || 'Share your celebration details'}
                  </h2>
                </div>

                {/* Anti-spam honeypot hidden from human users */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '-9999px',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden',
                  }}
                >
                  <label htmlFor="enquiry-website">Website</label>
                  <input
                    id="enquiry-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={handleChange}
                  />
                </div>

                {submission && (
                  <div className="form-status" role="status">
                    <strong
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.25rem',
                        fontWeight: 500,
                      }}
                    >
                      Enquiry Saved Successfully
                    </strong>
                    <p className="body-copy" style={{ fontSize: '0.9rem' }}>
                      Thank you, {submission.payload.fullName}. Your enquiry for{' '}
                      <strong>{submission.payload.eventType}</strong> (
                      {submission.payload.eventDate},{' '}
                      {submission.payload.eventLocation}) has been recorded. Our
                      studio team will reach out shortly, or call{' '}
                      <a
                        href={normalizeTelHref(contact.phone)}
                        className="phone-number"
                        style={{
                          color: 'var(--accent-champagne)',
                          textDecoration: 'underline',
                        }}
                      >
                        {contact.phone || STUDIO_INFO.contact.phoneDisplay}
                      </a>
                      .
                    </p>
                  </div>
                )}

                {notConfiguredNotice && (
                  <div className="form-status" role="status">
                    <strong
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.25rem',
                        fontWeight: 500,
                      }}
                    >
                      Enquiry Validated (Database Setup Pending)
                    </strong>
                    <p className="body-copy" style={{ fontSize: '0.9rem' }}>
                      {notConfiguredNotice.error}
                    </p>
                  </div>
                )}

                {submitError && (
                  <div className="form-status" role="alert">
                    <strong
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.2rem',
                        fontWeight: 500,
                      }}
                    >
                      Submission Notice
                    </strong>
                    <p className="body-copy" style={{ fontSize: '0.9rem' }}>
                      {submitError}
                    </p>
                  </div>
                )}

                <div className="form-row-two">
                  <div className="field">
                    <label htmlFor="enquiry-fullName" className="field__label">
                      Full Name *
                    </label>
                    <input
                      id="enquiry-fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      className="field__control"
                      value={form.fullName}
                      onChange={handleChange}
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.fullName)}
                      required
                    />
                    {errors.fullName && (
                      <span className="field__error">{errors.fullName}</span>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="enquiry-phone" className="field__label">
                      Phone Number *
                    </label>
                    <input
                      id="enquiry-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      className="field__control"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+91 98XXXXXXXX"
                      aria-invalid={Boolean(errors.phone)}
                      required
                    />
                    {errors.phone && (
                      <span className="field__error">{errors.phone}</span>
                    )}
                  </div>
                </div>

                <div className="form-row-two">
                  <div className="field">
                    <label htmlFor="enquiry-email" className="field__label">
                      Email *
                    </label>
                    <input
                      id="enquiry-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      className="field__control"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(errors.email)}
                      required
                    />
                    {errors.email && (
                      <span className="field__error">{errors.email}</span>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="enquiry-eventType" className="field__label">
                      Event Type *
                    </label>
                    <select
                      id="enquiry-eventType"
                      name="eventType"
                      className="field__control"
                      value={form.eventType}
                      onChange={handleChange}
                    >
                      {EVENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {errors.eventType && (
                      <span className="field__error">{errors.eventType}</span>
                    )}
                  </div>
                </div>

                <div className="form-row-two">
                  <div className="field">
                    <label htmlFor="enquiry-eventDate" className="field__label">
                      Event Date *
                    </label>
                    <input
                      id="enquiry-eventDate"
                      name="eventDate"
                      type="date"
                      className="field__control"
                      value={form.eventDate}
                      onChange={handleChange}
                      aria-invalid={Boolean(errors.eventDate)}
                      required
                    />
                    {errors.eventDate && (
                      <span className="field__error">{errors.eventDate}</span>
                    )}
                  </div>

                  <div className="field">
                    <label
                      htmlFor="enquiry-eventLocation"
                      className="field__label"
                    >
                      Event Location *
                    </label>
                    <input
                      id="enquiry-eventLocation"
                      name="eventLocation"
                      type="text"
                      className="field__control"
                      value={form.eventLocation}
                      onChange={handleChange}
                      placeholder="City / Venue"
                      aria-invalid={Boolean(errors.eventLocation)}
                      required
                    />
                    {errors.eventLocation && (
                      <span className="field__error">
                        {errors.eventLocation}
                      </span>
                    )}
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="enquiry-message" className="field__label">
                    Message *
                  </label>
                  <textarea
                    id="enquiry-message"
                    name="message"
                    className="field__control field__textarea"
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Tell us about your functions, tentative schedule, and what matters most to your family."
                    aria-invalid={Boolean(errors.message)}
                    required
                  />
                  {errors.message && (
                    <span className="field__error">{errors.message}</span>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                  }}
                >
                  <button
                    type="submit"
                    className="btn btn--primary"
                    disabled={submitting}
                  >
                    {submitting ? 'Sending...' : 'Send Enquiry'}
                  </button>

                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--text-subtle)',
                    }}
                  >
                    Protected by RLS &amp; anti-spam validation
                  </span>
                </div>
              </form>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
