export default function DataStateNotice({
  eyebrow = 'Archive Status',
  title,
  message,
  onRetry,
  actionLabel = 'Try Again',
}) {
  return (
    <div className="archive-notice" role="region" aria-label={title}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="archive-notice__title">{title}</h2>
      {message && <p className="body-copy">{message}</p>}
      {onRetry && (
        <div style={{ marginTop: '0.5rem' }}>
          <button type="button" onClick={onRetry} className="btn">
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
