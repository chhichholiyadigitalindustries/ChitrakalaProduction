import { useCallback, useEffect, useState } from 'react';
import {
  createAdminCategory,
  deleteAdminCategory,
  listAdminCategories,
  syncDefaultPhotographyCategories,
  updateAdminCategory,
} from '../../services/admin/adminCategoryService.js';
import { slugify } from '../../services/admin/adminDashboardService.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { useToast } from '../../components/admin/ToastContext.jsx';
import PageMeta from '../../components/ui/PageMeta.jsx';

const EMPTY_CAT = {
  name: '',
  slug: '',
  scope: 'album',
  display_order: 0,
  is_active: true,
};

export default function AdminCategoriesPage() {
  const { pushToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [form, setForm] = useState(EMPTY_CAT);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [syncingDefaults, setSyncingDefaults] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await listAdminCategories();
    setConfigured(res.configured);
    setCategories(res.data || []);
    setError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSync11Categories = async () => {
    setSyncingDefaults(true);
    const res = await syncDefaultPhotographyCategories();
    setSyncingDefaults(false);
    if (!res.ok) {
      pushToast({ title: 'Sync Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: 'Categories Updated',
      message: 'All 11 photography categories are now active.',
    });
    loadCategories();
  };

  const openCreate = () => {
    setEditingCat(null);
    setForm(EMPTY_CAT);
    setEditorOpen(true);
  };

  const openEdit = (cat) => {
    setEditingCat(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      scope: cat.scope,
      display_order: cat.display_order ?? 0,
      is_active: Boolean(cat.is_active),
    });
    setEditorOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = editingCat
      ? await updateAdminCategory(editingCat.id, form, editingCat.name)
      : await createAdminCategory(form);
    setSaving(false);

    if (!res.ok) {
      pushToast({ title: 'Save Failed', message: res.error, type: 'error' });
      return;
    }

    pushToast({
      title: editingCat ? 'Category Updated' : 'Category Created',
      message: `"${res.data.name}" saved.`,
    });
    setEditorOpen(false);
    loadCategories();
  };

  const handleToggleActive = async (cat) => {
    const res = await updateAdminCategory(
      cat.id,
      { ...cat, is_active: !cat.is_active },
      cat.name
    );
    if (!res.ok) {
      pushToast({ title: 'Update Failed', message: res.error, type: 'error' });
      return;
    }
    pushToast({
      title: !cat.is_active ? 'Category Activated' : 'Category Deactivated',
      message: cat.name,
    });
    loadCategories();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteAdminCategory(deleteTarget);
    setDeleting(false);

    if (!res.ok) {
      pushToast({ title: 'Cannot Delete', message: res.error, type: 'error' });
      setDeleteTarget(null);
      return;
    }

    pushToast({
      title: 'Category Deleted',
      message: `"${deleteTarget.name}" removed.`,
    });
    setDeleteTarget(null);
    loadCategories();
  };

  return (
    <>
      <PageMeta
        title="Categories | Admin"
        description="Manage album and film categories."
        robots="noindex, nofollow"
      />

      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Taxonomy</span>
          <h1 className="heading-lg" style={{ marginTop: '0.45rem' }}>
            Categories
          </h1>
        </div>
        <div className="admin-row-actions">
          <button
            type="button"
            className="btn"
            onClick={handleSync11Categories}
            disabled={syncingDefaults}
          >
            {syncingDefaults ? 'Syncing…' : 'Sync 11 Photography Categories'}
          </button>
          <button type="button" className="btn btn--primary" onClick={openCreate}>
            + Add Category
          </button>
        </div>
      </div>

      {!configured && (
        <div className="form-status" role="status">
          <p className="body-copy" style={{ fontSize: '0.88rem' }}>
            Connect Supabase in <code>.env.local</code> and run migration{' '}
            <code>005_dashboard_extensions.sql</code> to manage categories.
          </p>
        </div>
      )}

      {error && (
        <div className="form-status" role="alert">
          <p className="body-copy">{error}</p>
          <button type="button" className="btn" onClick={loadCategories}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="editorial-skeleton" style={{ height: '220px' }} />
      ) : categories.length === 0 ? (
        <div className="admin-empty-state">
          <h2 className="heading-md">No categories found</h2>
          <p className="body-copy">
            Add album or film categories to organize the public portfolio.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Scope</th>
                <th>Order</th>
                <th>Referenced By</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>
                    <strong style={{ color: 'var(--text-ivory)', fontWeight: 500 }}>
                      {cat.name}
                    </strong>
                    <div style={{ fontSize: '0.75rem' }}>/{cat.slug}</div>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{cat.scope}</td>
                  <td>{cat.display_order}</td>
                  <td>{cat.referenceCount} item(s)</td>
                  <td>
                    <span
                      className={`admin-badge ${
                        cat.is_active ? 'admin-badge--published' : ''
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="admin-btn-sm"
                        onClick={() => openEdit(cat)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="admin-btn-sm"
                        onClick={() => handleToggleActive(cat)}
                      >
                        {cat.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="admin-btn-sm admin-btn-sm--danger"
                        onClick={() => setDeleteTarget(cat)}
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

      {editorOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">Category</span>
                <h2 className="heading-md" style={{ marginTop: '0.35rem' }}>
                  {editingCat ? 'Edit Category' : 'Add Category'}
                </h2>
              </div>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setEditorOpen(false)}
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleSave}
              style={{ display: 'grid', gap: '1rem' }}
            >
              <div className="field">
                <label className="field__label" htmlFor="cat-name">
                  Category Name *
                </label>
                <input
                  id="cat-name"
                  className="field__control"
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      name: e.target.value,
                      slug: editingCat ? p.slug : slugify(e.target.value),
                    }))
                  }
                  required
                />
              </div>

              <div className="form-row-two">
                <div className="field">
                  <label className="field__label" htmlFor="cat-scope">
                    Scope
                  </label>
                  <select
                    id="cat-scope"
                    className="field__control"
                    value={form.scope}
                    disabled={Boolean(editingCat)}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, scope: e.target.value }))
                    }
                  >
                    <option value="album">Album Portfolio</option>
                    <option value="film">Wedding Films</option>
                  </select>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="cat-order">
                    Display Order
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    className="field__control"
                    value={form.display_order}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, display_order: e.target.value }))
                    }
                  />
                </div>
              </div>

              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, is_active: e.target.checked }))
                  }
                />
                <span>Active category</span>
              </label>

              <div className="admin-auth-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditorOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={
          (deleteTarget?.referenceCount || 0) > 0
            ? `"${deleteTarget?.name}" is currently referenced by ${deleteTarget?.referenceCount} item(s) and cannot be deleted until reassigned. Deactivate it instead.`
            : `Delete category "${deleteTarget?.name}"?`
        }
        confirmLabel={
          (deleteTarget?.referenceCount || 0) > 0 ? 'Acknowledge' : 'Delete'
        }
        destructive={(deleteTarget?.referenceCount || 0) === 0}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
