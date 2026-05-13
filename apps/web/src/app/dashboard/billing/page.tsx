export default function BillingPage() {
  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="1" y="4" width="22" height="16" rx="2" />
            <line x1="1" y1="10" x2="23" y2="10" />
          </svg>
          <span>Control plane</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">Billing</span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-page-hd">
          <div>
            <h1 className="dash-page-title">Billing</h1>
            <p className="dash-page-sub">Bitcoin invoices, webhook reconciliation, and payment state</p>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Coming soon</h2>
              <p className="dash-card-desc">
                Connect BTCPay Server webhooks and this page will surface every invoice with
                confirmation status, amounts, and reconciliation state.
              </p>
            </div>
          </div>
          <div className="d-empty" style={{ padding: "48px 24px" }}>
            <div className="d-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <rect x="1" y="4" width="22" height="16" rx="2" />
                <line x1="1" y1="10" x2="23" y2="10" />
              </svg>
            </div>
            <strong>No invoices yet</strong>
            <p>Billing is designed around BTCPay Server webhooks and on-chain settlement.</p>
          </div>
        </div>
      </div>
    </>
  );
}
