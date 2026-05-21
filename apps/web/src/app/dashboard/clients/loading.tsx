export default function ClientsLoading() {
  return (
    <div className="app-content">
      <div className="page-hdr">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="skeleton skeleton-title" style={{ width: 180 }} />
          <div className="skeleton skeleton-text" style={{ width: 280 }} />
        </div>
      </div>

      <div className="stats-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: loading skeleton
          <div key={index} className="skeleton skeleton-stat" />
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {Array.from({ length: 2 }).map((_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: loading skeleton
          <div key={index} className="skeleton-card" style={{ minHeight: 220 }} />
        ))}
      </div>

      <div className="skeleton-card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="skeleton skeleton-text" style={{ width: 160 }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: 8 }}>
          {Array.from({ length: 6 }).map((_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: loading skeleton
            <div key={index} className="skeleton skeleton-row" />
          ))}
        </div>
      </div>
    </div>
  );
}
