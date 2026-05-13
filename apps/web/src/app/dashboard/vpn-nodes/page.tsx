export default function VpnNodesPage() {
  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span>Infrastructure</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">VPN Nodes</span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-page-hd">
          <div>
            <h1 className="dash-page-title">VPN Nodes</h1>
            <p className="dash-page-sub">Per-node detail, WireGuard config, and enrollment tokens</p>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Coming soon</h2>
              <p className="dash-card-desc">
                Detailed per-node view with WireGuard peer lists, enrollment token management, and
                decommission controls. Node inventory is visible on the Overview page.
              </p>
            </div>
          </div>
          <div className="d-empty" style={{ padding: "48px 24px" }}>
            <div className="d-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </div>
            <strong>Per-node detail view</strong>
            <p>Use the Overview to see the live node inventory in the meantime.</p>
          </div>
        </div>
      </div>
    </>
  );
}
