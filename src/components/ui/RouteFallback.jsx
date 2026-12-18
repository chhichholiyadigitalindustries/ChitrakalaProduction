export default function RouteFallback({ label = 'Preparing Chapter…', fullScreen = false }) {
  return (
    <div
      className="section surface-obsidian route-fallback"
      style={{
        minHeight: fullScreen ? '100vh' : '64vh',
        display: 'grid',
        placeItems: 'center',
        paddingTop: fullScreen ? '2rem' : 'calc(var(--header-height) + 2rem)',
      }}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="route-fallback__inner">
        <span className="eyebrow">Chitrakala Production</span>
        <span className="route-fallback__line" aria-hidden="true" />
        <span className="route-fallback__label">{label}</span>
      </div>
    </div>
  );
}
