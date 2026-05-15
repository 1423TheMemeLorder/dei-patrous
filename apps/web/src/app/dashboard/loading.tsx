export default function DashboardLoading() {
  return (
    <div className="app-content">
      <div className="page-hdr">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="skeleton skeleton-title" style={{ width: 180 }} />
          <div className="skeleton skeleton-text" style={{ width: 260 }} />
        </div>
      </div>
      <div className="stats-grid">
        {Array.from({ length: 4 }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: loading skeleton
          <div key={i} className="skeleton skeleton-stat" />
        ))}
      </div>
      <div className="skeleton-card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="skeleton skeleton-text" style={{ width: 140 }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: 8 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: loading skeleton
            <div key={i} className="skeleton skeleton-row" />
          ))}
        </div>
      </div>
    </div>
  );
}
