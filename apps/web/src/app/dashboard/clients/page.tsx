export default function ClientsPage() {
  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Control plane</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">Clients</span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-page-hd">
          <div>
            <h1 className="dash-page-title">Clients</h1>
            <p className="dash-page-sub">Customer accounts, entitlements, and assigned regions</p>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Coming soon</h2>
              <p className="dash-card-desc">
                Wire up the clients API endpoint and this page will list every account with
                subscription status, assigned regions, and active device count.
              </p>
            </div>
          </div>
          <div className="d-empty" style={{ padding: "48px 24px" }}>
            <div className="d-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <strong>No clients yet</strong>
            <p>Client management will be built on top of the auth and billing modules.</p>
          </div>
        </div>
      </div>
    </>
  );
}
