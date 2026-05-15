export default function TablePageLoading() {
  return (
    <div className="app-content">
      <div className="skeleton-card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12 }}>
          <div className="skeleton skeleton-text" style={{ width: 220, height: 32 }} />
          <div className="skeleton skeleton-text" style={{ width: 120, height: 32 }} />
          <div style={{ marginLeft: "auto" }}>
            <div className="skeleton skeleton-text" style={{ width: 100, height: 32 }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: 8 }}>
          {Array.from({ length: 8 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: loading skeleton
            <div key={i} className="skeleton skeleton-row" />
          ))}
        </div>
      </div>
    </div>
  );
}
