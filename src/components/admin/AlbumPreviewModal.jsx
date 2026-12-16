import EditorialFrame from '../media/EditorialFrame.jsx';

function formatPreviewDate(isoDate) {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function AlbumPreviewModal({
  open,
  album,
  photos = [],
  onClose,
  onPublish,
  canPublish = false,
  publishing = false,
}) {
  if (!open || !album) return null;

  const displayPhotos = photos.map((p, idx) => ({
    id: p.id || p.clientId || `preview-${idx}`,
    src: p.image_url || p.previewUrl || '',
    title: p.image_title || `Plate ${String(idx + 1).padStart(2, '0')}`,
    aspectRatio: p.aspect_ratio || '4/5',
    isCover: Boolean(p.isCover),
  }));

  const coverPhoto =
    displayPhotos.find((p) => p.isCover) ||
    (album.cover_image ? { src: album.cover_image, title: album.title } : displayPhotos[0]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Album preview: ${album.title || 'Untitled Album'}`}
    >
      <div className="modal-panel album-preview-modal">
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {album.is_published ? 'Published Album Preview' : 'Draft Preview Before Publishing'}
            </span>
            <h2 className="heading-lg" style={{ marginTop: '0.35rem' }}>
              {album.title || 'Untitled Wedding Album'}
            </h2>
          </div>

          <button type="button" className="modal-btn" onClick={onClose}>
            Close Preview
          </button>
        </div>

        <div className="album-preview-meta">
          <div>
            <span className="album-preview-meta__label">Category</span>
            <span className="album-preview-meta__value">{album.category || 'Weddings'}</span>
          </div>
          {album.couple_names && (
            <div>
              <span className="album-preview-meta__label">Couple</span>
              <span className="album-preview-meta__value">{album.couple_names}</span>
            </div>
          )}
          {album.event_date && (
            <div>
              <span className="album-preview-meta__label">Date</span>
              <span className="album-preview-meta__value">
                {formatPreviewDate(album.event_date)}
              </span>
            </div>
          )}
          {album.event_location && (
            <div>
              <span className="album-preview-meta__label">Location</span>
              <span className="album-preview-meta__value">{album.event_location}</span>
            </div>
          )}
          <div>
            <span className="album-preview-meta__label">Photographs</span>
            <span className="album-preview-meta__value">
              {displayPhotos.length} / 10 Plates
            </span>
          </div>
        </div>

        {album.description && (
          <p className="body-copy" style={{ maxWidth: '72ch' }}>
            {album.description}
          </p>
        )}

        {coverPhoto?.src && (
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '0.65rem' }}>
              Album Cover Photograph
            </span>
            <EditorialFrame
              src={coverPhoto.src}
              alt={`${album.title || 'Wedding album'} cover`}
              aspectRatio="16/9"
              eager
            />
          </div>
        )}

        <div>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '0.85rem' }}>
            Album Gallery ({displayPhotos.length} Photographs)
          </span>
          {displayPhotos.length === 0 ? (
            <div className="admin-empty-state">
              <p className="body-copy">No photographs selected yet.</p>
            </div>
          ) : (
            <div className="album-preview-grid">
              {displayPhotos.map((photo, idx) => (
                <figure key={photo.id} className="album-preview-tile">
                  <div className="album-preview-tile__img">
                    <img src={photo.src} alt={photo.title} loading="lazy" />
                    {photo.isCover && (
                      <span className="album-slot__cover-tag">Cover</span>
                    )}
                  </div>
                  <figcaption className="album-preview-tile__cap">
                    {String(idx + 1).padStart(2, '0')} · {photo.title}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>

        <div className="admin-auth-actions" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={onClose}>
            Back to Editor
          </button>
          {typeof onPublish === 'function' && !album.is_published && (
            <button
              type="button"
              className="btn btn--primary"
              disabled={!canPublish || publishing}
              onClick={onPublish}
            >
              {publishing ? 'Publishing…' : 'Publish Album'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
