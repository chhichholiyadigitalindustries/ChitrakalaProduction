import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ENQUIRY_STATUSES,
  listAdminEnquiries,
  updateEnquiryStatus,
} from '../../services/admin/adminEnquiryService.js';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

function sanitizeTel(phone) {
  return (phone || '').replace(/[^\d+]/g, '');
}

function sanitizeWa(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

export default function AdminEnquiriesPage() {
  const { pushToast } = useToast();
  const [enquiries, setEnquiries] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeEnquiry, setActiveEnquiry] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await listAdminEnquiries();
    setConfigured(res.configured);
    setEnquiries(res.data || []);
    setError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.customer_name} ${item.phone} ${item.email} ${item.event_type} ${item.event_location || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, search, statusFilter]);

  const handleStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    const res = await updateEnquiryStatus(id, nextStatus);
    setUpdatingId(null);

    if (!res.ok) {
      pushToast({ title: 'Update Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: 'Enquiry Updated',
      message: `Marked as "${nextStatus}".`,
    });
    if (activeEnquiry?.id === id) {
      setActiveEnquiry(res.data);
    }
    loadEnquiries();
  };

  return (
    <>
      <PageMeta
        title="Enquiries Inbox | Admin"
        description="Private client enquiry inbox for Chitrakala Production."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Private Client Inbox</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Enquiries
          </h1>
        </div>
        <button type="button" className="btn" onClick={loadEnquiries}>
          Refresh
        </button>
      </div>

      {!configured && (
        <div className="form-status" role="status">
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            Connect Supabase in <code>.env.local</code> to view submitted client
            enquiries protected by administrator RLS policies.
          </p>
        </div>
      )}

      {error && (
        <div className="form-status" role="alert">
          <p className="body-copy">{error}</p>
          <button type="button" className="btn" onClick={loadEnquiries}>
            Retry
          </button>
        </div>
      )}

      <div className="admin-toolbar">
        <input
          type="search"
          className="field__control admin-toolbar__search"
          placeholder="Search name, phone, email, location…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search enquiries"
        />

        <select
          className="field__control"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by enquiry status"
        >
          <option value="all">All Statuses</option>
          {ENQUIRY_STATUSES.map((st) => (
            <option key={st} value={st} style={{ textTransform: 'capitalize' }}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '240px' }} />
      ) : filtered.length === 0 ? (
        <div className="admin-empty-state">
          <h2 className="heading-md">No enquiries found</h2>
          <p className="body-copy">
            {enquiries.length === 0
              ? 'Client enquiries submitted from the Contact page will appear here.'
              : 'No enquiries matched your current filter.'}
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone &amp; Email</th>
                <th>Event</th>
                <th>Event Date &amp; Location</th>
                <th>Received</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong style={{ color: 'var(--text-ivory)', fontWeight: 500 }}>
                      {item.customer_name}
                    </strong>
                  </td>
                  <td>
                    <div>{item.phone}</div>
                    <div style={{ fontSize: '0.78rem' }}>{item.email}</div>
                  </td>
                  <td>{item.event_type}</td>
                  <td>
                    <div>{item.event_date || '—'}</div>
                    <div style={{ fontSize: '0.78rem' }}>
                      {item.event_location || '—'}
                    </div>
                  </td>
                  <td>
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString('en-IN')
                      : '—'}
                  </td>
                  <td>
                    <span className="admin-badge admin-badge--gold">
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="admin-btn-sm"
                        onClick={() => setActiveEnquiry(item)}
                      >
                        View
                      </button>
                      <a
                        href={`tel:${sanitizeTel(item.phone)}`}
                        className="admin-btn-sm"
                      >
                        Call
                      </a>
                      <a
                        href={`https://wa.me/${sanitizeWa(item.phone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-btn-sm"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Full Enquiry Drawer / Modal */}
      {activeEnquiry && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveEnquiry(null)}
        >
          <div
            className="modal-panel"
            style={{ maxWidth: '640px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">Enquiry Detail</span>
                <h2 className="heading-md" style={{ marginTop: '0.35rem' }}>
                  {activeEnquiry.customer_name}
                </h2>
              </div>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setActiveEnquiry(null)}
              >
                Close
              </button>
            </div>

            <div className="admin-meta-grid">
              <div>
                <span className="album-meta-item__label">Phone</span>
                <div>{activeEnquiry.phone}</div>
              </div>
              <div>
                <span className="album-meta-item__label">Email</span>
                <div>{activeEnquiry.email}</div>
              </div>
              <div>
                <span className="album-meta-item__label">Event Type</span>
                <div>{activeEnquiry.event_type}</div>
              </div>
              <div>
                <span className="album-meta-item__label">Event Date &amp; Place</span>
                <div>
                  {activeEnquiry.event_date || '—'} ·{' '}
                  {activeEnquiry.event_location || '—'}
                </div>
              </div>
            </div>

            <div>
              <span className="album-meta-item__label">Message</span>
              <p
                className="body-copy"
                style={{
                  marginTop: '0.4rem',
                  color: 'var(--text-ivory)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {activeEnquiry.message}
              </p>
            </div>

            <div className="admin-row-actions">
              <button
                type="button"
                className="admin-btn-sm"
                disabled={updatingId === activeEnquiry.id}
                onClick={() => handleStatusChange(activeEnquiry.id, 'contacted')}
              >
                Mark Contacted
              </button>
              <button
                type="button"
                className="admin-btn-sm"
                disabled={updatingId === activeEnquiry.id}
                onClick={() => handleStatusChange(activeEnquiry.id, 'confirmed')}
              >
                Mark Confirmed
              </button>
              <button
                type="button"
                className="admin-btn-sm"
                disabled={updatingId === activeEnquiry.id}
                onClick={() => handleStatusChange(activeEnquiry.id, 'closed')}
              >
                Mark Closed
              </button>
              <a
                href={`tel:${sanitizeTel(activeEnquiry.phone)}`}
                className="admin-btn-sm"
              >
                Call Client
              </a>
              <a
                href={`https://wa.me/${sanitizeWa(activeEnquiry.phone)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn-sm"
              >
                WhatsApp Chat ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
