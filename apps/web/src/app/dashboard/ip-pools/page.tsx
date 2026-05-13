export default function IpPoolsPage() {
  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
          </svg>
          <span>Infrastructure</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">IP Pools</span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-page-hd">
          <div>
            <h1 className="dash-page-title">IP Pools</h1>
            <p className="dash-page-sub">Exit IP inventory, assignments, and gateway pool utilisation</p>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Coming soon</h2>
              <p className="dash-card-desc">
                View all exit IPs across gateway pools, their assignment status, and which clients
                are mapped to each address.
              </p>
            </div>
          </div>
          <div className="d-empty" style={{ padding: "48px 24px" }}>
            <div className="d-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <circle cx="12" cy="12" r="3" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
              </svg>
            </div>
            <strong>No IP pools configured</strong>
            <p>IP pool management will be layered on top of the node inventory.</p>
          </div>
        </div>
      </div>
    </>
  );
}
