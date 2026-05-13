export default function ActivityPage() {
  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
          </svg>
          <span>Infrastructure</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">Activity</span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-page-hd">
          <div>
            <h1 className="dash-page-title">Activity</h1>
            <p className="dash-page-sub">Heartbeat events, enrollment history, and audit trail</p>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Coming soon</h2>
              <p className="dash-card-desc">
                Live feed of node heartbeats, client connections, enrollment events, and admin
                actions — sourced from the API event log.
              </p>
            </div>
          </div>
          <div className="d-empty" style={{ padding: "48px 24px" }}>
            <div className="d-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            </div>
            <strong>No activity yet</strong>
            <p>Events will appear here once nodes are enrolled and heartbeating.</p>
          </div>
        </div>
      </div>
    </>
  );
}
