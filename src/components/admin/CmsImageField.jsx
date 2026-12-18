import { useRef, useState } from 'react';
import { publicAsset } from '../../config/seo.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  BUCKET_RULES,
  STORAGE_BUCKETS,
  uploadMediaFile,
} from '../../services/storageService.js';
import { useToast } from './ToastContext.jsx';

export default function CmsImageField({
  id,
  label,
  value,
  onChange,
  bucket = STORAGE_BUCKETS.WEDDING_PHOTOS,
  folder = 'cms',
  defaultValue = '',
  helperText = '',
}) {
  const { pushToast } = useToast();
  const { status: authStatus, isAuthorizedAdmin } = useAuth();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const maxLabel = BUCKET_RULES[bucket]?.maxLabel || '20 MB';
  const sessionRestoring = authStatus === 'loading';
  const uploadDisabled = uploading || sessionRestoring || !isAuthorizedAdmin;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);
    setProgress(0);
    const res = await uploadMediaFile({
      bucket,
      folder,
      file,
      onProgress: (pct) => setProgress(pct),
    });
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';

    if (!res.ok) {
      setUploadError(res.error);
      pushToast({ title: 'Upload Failed', message: res.error, type: 'error' });
      return;
    }

    onChange(res.publicUrl);
    pushToast({
      title: 'Image Uploaded',
      message: 'Optimized & saved to Supabase Storage.',
    });
  };

  const previewUrl = value ? publicAsset(value) : '';

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: previewUrl ? '84px 1fr' : '1fr',
          gap: '0.85rem',
          alignItems: 'center',
        }}
      >
        {previewUrl && (
          <div
            style={{
              width: '84px',
              height: '84px',
              border: '1px solid var(--border-dark)',
              backgroundColor: 'var(--bg-obsidian)',
              overflow: 'hidden',
            }}
          >
            <img
              src={previewUrl}
              alt={`${label} preview`}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        )}

        <div style={{ display: 'grid', gap: '0.55rem' }}>
          <input
            id={id}
            type="text"
            className="field__control"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://... or /studio-media/..."
          />

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
              alignItems: 'center',
            }}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="admin-btn-sm"
              disabled={uploadDisabled}
              onClick={() => fileRef.current?.click()}
            >
              {sessionRestoring
                ? 'Restoring Session…'
                : uploading
                ? `Uploading ${progress}%`
                : 'Upload Image'}
            </button>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
              Maximum image size: {maxLabel}
            </span>
            {defaultValue && value !== defaultValue && (
              <button
                type="button"
                className="admin-btn-sm"
                onClick={() => {
                  setUploadError(null);
                  onChange(defaultValue);
                }}
              >
                Restore Default
              </button>
            )}
            {value && (
              <button
                type="button"
                className="admin-btn-sm"
                onClick={() => {
                  setUploadError(null);
                  onChange('');
                }}
              >
                Clear
              </button>
            )}
          </div>
          {uploadError && (
            <span className="field__error" role="alert">
              {uploadError}
            </span>
          )}
        </div>
      </div>

      {helperText && (
        <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
          {helperText}
        </span>
      )}
    </div>
  );
}
