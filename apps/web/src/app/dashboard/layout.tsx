import Link from "next/link";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dash-root">
      {/* ── Sidebar ──────────────────────────────────── */}
      <aside className="dash-sidebar">
        {/* Brand */}
        <div className="dash-brand">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5" />
            <line x1="12" y1="2" x2="12" y2="22" />
            <line x1="2" y1="8.5" x2="22" y2="8.5" />
            <line x1="2" y1="15.5" x2="22" y2="15.5" />
          </svg>
          <span>Dei Patrous</span>
        </div>

        {/* Nav */}
        <span className="dash-nav-label">Control plane</span>

        <Link href="/dashboard" className="dash-nav-item active">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <span>Overview</span>
        </Link>

        <Link href="/dashboard/clients" className="dash-nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Clients</span>
        </Link>

        <Link href="/dashboard/billing" className="dash-nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="1" y="4" width="22" height="16" rx="2" />
            <line x1="1" y1="10" x2="23" y2="10" />
          </svg>
          <span>Billing</span>
        </Link>

        <span className="dash-nav-label">Infrastructure</span>

        <Link href="/dashboard/vpn-nodes" className="dash-nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span>VPN Nodes</span>
        </Link>

        <Link href="/dashboard/activity" className="dash-nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
          </svg>
          <span>Activity</span>
        </Link>

        <Link href="/dashboard/ip-pools" className="dash-nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
          </svg>
          <span>IP Pools</span>
        </Link>

        <div className="dash-sidebar-spacer" />

        <div className="dash-sidebar-footer">
          <div className="dash-sys-dot" />
          <span>All systems nominal</span>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────────────── */}
      <div className="dash-content">{children}</div>
    </div>
  );
}
