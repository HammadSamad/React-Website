/* Shown while a route's lazy chunk is being fetched. Kept intentionally
   lightweight so it stays inside the initial bundle. */
export default function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      style={{ minHeight: '55vh', display: 'grid', placeItems: 'center' }}
    >
      <span
        className="loading-spinner"
        style={{
          width: 34,
          height: 34,
          display: 'inline-block',
          borderRadius: '50%',
          border: '3px solid rgba(195, 161, 91, 0.25)',
          borderTopColor: '#C3A15B',
        }}
      />
    </div>
  );
}
