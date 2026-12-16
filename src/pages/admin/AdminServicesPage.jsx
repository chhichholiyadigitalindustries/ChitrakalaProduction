import { useCallback, useEffect, useState } from 'react';
import { STUDIO_INFO } from '../../config/studio.js';
import { clearPublicQueryCache } from '../../lib/queryCache.js';
import {
  deleteAdminService,
  loadWebsiteContentBundle,
  saveAdminService,
} from '../../services/admin/adminContentService.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

export default function AdminServicesPage() {
  const { pushToast } = useToast();
  const [configured, setConfigured] = useState(true);
  const [servicesAvailable, setServicesAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState([]);
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await loadWebsiteContentBundle();
    setConfigured(res.configured);
    setServicesAvailable(res.servicesAvailable !== false);
    setServices(res.services || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!modal) return;
    setSaving(true);
    const res = await saveAdminService(modal);
    setSaving(false);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }

    clearPublicQueryCache('services:');
    pushToast({
      title: modal.id ? 'Service Updated' : 'Service Created',
      message: res.data.title,
    });
    setModal(null);
    loadData();
  };

  const handleSeedDefaults = async () => {
    setSaving(true);
    for (let i = 0; i < STUDIO_INFO.services.length; i += 1) {
      const s = STUDIO_INFO.services[i];
      await saveAdminService({
        title: s.title,
        description: s.summary,
        is_active: true,
        display_order: i + 1,
      });
    }
    setSaving(false);
    clearPublicQueryCache('services:');
    pushToast({
      title: 'Services Seeded',
      message: 'All 9 default studio services saved to Supabase.',
    });
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteAdminService(deleteTarget.id);
    if (!res.ok) {
      pushToast({ title: 'Delete Failed', message: res.error, type: 'error' });
      return;
    }
    clearPublicQueryCache('services:');
    pushToast({ title: 'Service Removed', message: deleteTarget.title });
    setDeleteTarget(null);
    loadData();
  };

  return (
    <>
      <PageMeta
        title="Studio Services | Admin"
        description="Manage photography and videography services displayed across the studio website."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Offerings</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Services Management
          </h1>
        </div>
        <div className="admin-row-actions">
          {servicesAvailable && services.length === 0 && (
            <button
              type="button"
              className="btn"
              disabled={saving || !configured}
              onClick={handleSeedDefaults}
            >
              Load Default 9 Services
            </button>
          )}
          <button
            type="button"
            className="btn btn--primary"
            disabled={!servicesAvailable || !configured}
            onClick={() =>
              setModal({
                title: '',
                description: '',
                image_url: '',
                is_active: true,
                display_order: services.length + 1,
              })
            }
          >
            + Add Service
          </button>
        </div>
      </div>

      {configured && !servicesAvailable && (
        <div className="form-status" role="status">
          <p className="body-copy">
            The <code>services</code> table has not been created in Supabase yet. Run{' '}
            <code>supabase/CMS_FULL_SYSTEM_SETUP.sql</code> in Supabase SQL Editor to enable full Services editing.
          </p>
        </div>
      )}

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '240px' }} />
      ) : (
        <section className="admin-panel">
          {services.length === 0 ? (
            <p className="body-copy">
              No services stored in Supabase yet. Public pages display the default studio services until rows are added.
            </p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((svc) => (
                    <tr key={svc.id}>
                      <td>{svc.display_order}</td>
                      <td>
                        <strong style={{ color: 'var(--text-ivory)' }}>
                          {svc.title}
                        </strong>
                      </td>
                      <td style={{ maxWidth: '40ch', fontSize: '0.84rem' }}>
                        {svc.description}
                      </td>
                      <td>
                        <span
                          className={`admin-badge ${
                            svc.is_active ? 'admin-badge--published' : ''
                          }`}
                        >
                          {svc.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-btn-sm"
                            onClick={() => setModal(svc)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="admin-btn-sm admin-btn-sm--danger"
                            onClick={() => setDeleteTarget(svc)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {modal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <h2 className="heading-md">
                {modal.id ? 'Edit Service' : 'Add Service'}
              </h2>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setModal(null)}
              >
                Close
              </button>
            </div>
            <form
              onSubmit={handleSave}
              style={{ display: 'grid', gap: '1rem' }}
            >
              <div className="field">
                <label className="field__label" htmlFor="svc-title">
                  Title *
                </label>
                <input
                  id="svc-title"
                  className="field__control"
                  value={modal.title}
                  onChange={(e) =>
                    setModal((p) => ({ ...p, title: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="svc-desc">
                  Description
                </label>
                <textarea
                  id="svc-desc"
                  className="field__control field__textarea"
                  value={modal.description || ''}
                  onChange={(e) =>
                    setModal((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </div>
              <div className="form-row-two">
                <div className="field">
                  <label className="field__label" htmlFor="svc-order">
                    Display Order
                  </label>
                  <input
                    id="svc-order"
                    type="number"
                    className="field__control"
                    value={modal.display_order ?? 0}
                    onChange={(e) =>
                      setModal((p) => ({ ...p, display_order: e.target.value }))
                    }
                  />
                </div>
                <label
                  className="admin-checkbox"
                  style={{ alignSelf: 'end', paddingBottom: '0.6rem' }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(modal.is_active)}
                    onChange={(e) =>
                      setModal((p) => ({ ...p, is_active: e.target.checked }))
                    }
                  />
                  <span>Visible on Website</span>
                </label>
              </div>
              <div className="admin-auth-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Save Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Service"
        message={`Delete service "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
