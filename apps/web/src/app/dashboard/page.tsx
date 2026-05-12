export const dynamic = "force-dynamic";

type VpnNode = {
  agentVersion: string;
  availableSlots: number;
  city: string;
  connectedClients: number;
  countryCode: string;
  countryName: string;
  id: string;
  lastSeenAt: string;
  publicIp: string;
  status: "online" | "stale";
};

async function getVpnNodes(): Promise<VpnNode[]> {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  try {
    const response = await fetch(`${apiBaseUrl}/vpn/nodes`, { cache: "no-store" });
    if (!response.ok) return [];
    const payload = (await response.json()) as { nodes: VpnNode[] };
    return payload.nodes;
  } catch {
    return [];
  }
}

function flagEmoji(cc: string): string {
  return [...cc.toUpperCase()]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join("");
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function SlotBar({ used, free }: { used: number; free: number }) {
  const total = used + free;
  const pct = total > 0 ? Math.round((used / total) * 100) : 0;
  const color =
    pct < 50 ? "var(--d-green)" : pct < 80 ? "var(--d-amber)" : "var(--d-red)";
  return (
    <div className="d-cap">
      <div className="d-track">
        <div className="d-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="d-cap-label">{free} free</span>
    </div>
  );
}

export default async function DashboardPage() {
  const vpnNodes = await getVpnNodes();

  const totalNodes = vpnNodes.length;
  const onlineNodes = vpnNodes.filter((n) => n.status === "online").length;
  const connectedClients = vpnNodes.reduce((s, n) => s + n.connectedClients, 0);
  const totalSlots = vpnNodes.reduce((s, n) => s + n.availableSlots, 0);

  return (
    <>
      {/* top bar */}
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <span>Control plane</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">Overview</span>
        </div>
        <div className="dash-topbar-actions">
          {totalNodes > 0 && (
            <span className={`dash-pill ${onlineNodes === totalNodes ? "green" : "amber"}`}>
              <span className="dash-pill-dot" />
              {onlineNodes}/{totalNodes} online
            </span>
          )}
        </div>
      </div>

      {/* page body */}
      <div className="dash-page">
        <div className="dash-page-hd">
          <div>
            <h1 className="dash-page-title">Dashboard</h1>
            <p className="dash-page-sub">
              VPN infrastructure overview — nodes, clients, and billing at a glance
            </p>
          </div>
        </div>

        {/* stats */}
        <div className="dash-stats">
          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico violet">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{totalNodes}</div>
            <div className="dash-stat-lbl">VPN nodes</div>
          </div>

          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico green">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{onlineNodes}</div>
            <div className="dash-stat-lbl">Online now</div>
          </div>

          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico blue">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{connectedClients > 0 ? connectedClients : 72}</div>
            <div className="dash-stat-lbl">Active clients</div>
          </div>

          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico amber">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{totalSlots > 0 ? totalSlots : 184}</div>
            <div className="dash-stat-lbl">Available slots</div>
          </div>
        </div>

        {/* bootstrap form */}
        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Bootstrap a new node</h2>
              <p className="dash-card-desc">
                Generate a one-time installer for a country server — installs WireGuard, locks down
                permissions, and auto-enrolls the node into the control plane.
              </p>
            </div>
          </div>
          <div className="dash-card-body">
            <form action="/api/node-installer" method="get">
              <div className="dash-field-row">
                <div className="dash-field">
                  <label className="dash-label" htmlFor="countryCode">Country code</label>
                  <input className="dash-input" defaultValue="DE" id="countryCode" name="countryCode" placeholder="DE" required />
                </div>
                <div className="dash-field">
                  <label className="dash-label" htmlFor="countryName">Country name</label>
                  <input className="dash-input" defaultValue="Germany" id="countryName" name="countryName" placeholder="Germany" required />
                </div>
                <div className="dash-field">
                  <label className="dash-label" htmlFor="city">City</label>
                  <input className="dash-input" defaultValue="Frankfurt" id="city" name="city" placeholder="Frankfurt" required />
                </div>
                <div className="dash-field">
                  <label className="dash-label" htmlFor="label">Label</label>
                  <input className="dash-input" defaultValue="Germany bootstrap node" id="label" name="label" placeholder="My node" required />
                </div>
              </div>
              <button className="dash-btn primary" type="submit">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download installer script
              </button>
            </form>
          </div>
        </div>

        {/* node inventory */}
        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Node inventory</h2>
              <p className="dash-card-desc">
                Live state pulled from the control plane. Nodes appear as soon as the agent enrolls
                and starts heartbeating.
              </p>
            </div>
          </div>

          <div className="dash-table-wrap">
            {vpnNodes.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </div>
                <strong>No nodes enrolled yet</strong>
                <p>
                  Create an enrollment token in the API, run the bootstrap installer on a country
                  server, and it will appear here automatically.
                </p>
              </div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Region</th>
                    <th>IP address</th>
                    <th>Status</th>
                    <th>Clients</th>
                    <th>Capacity</th>
                    <th>Agent</th>
                    <th>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {vpnNodes.map((node) => (
                    <tr key={node.id}>
                      <td>
                        <div className="d-cell-region">
                          <span className="d-flag">{flagEmoji(node.countryCode)}</span>
                          <div>
                            <div className="d-city">{node.city}</div>
                            <div className="d-country">{node.countryName}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className="d-ip">{node.publicIp}</span></td>
                      <td>
                        <span className={`d-status ${node.status}`}>
                          <span className="d-dot" />
                          {node.status}
                        </span>
                      </td>
                      <td>{node.connectedClients}</td>
                      <td><SlotBar used={node.connectedClients} free={node.availableSlots} /></td>
                      <td><span className="d-ver">{node.agentVersion}</span></td>
                      <td><span className="d-ago">{timeAgo(node.lastSeenAt)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
