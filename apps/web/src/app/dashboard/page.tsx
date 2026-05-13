import Link from "next/link";

export const dynamic = "force-dynamic";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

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

type Client = {
  id: string;
  name: string;
  email: string;
  plan: string;
  status: string;
  region: string;
  devices: number;
  joinedAt: string;
};

type IpPool = {
  id: string;
  name: string;
  cidr: string;
  gateway: string;
  countryCode: string;
  region: string;
  status: string;
  assignedIps: number;
  totalIps: number;
  createdAt: string;
};

type Invoice = {
  id: string;
  btcpayId: string;
  clientEmail: string;
  amountSats: number;
  amountUsd: number;
  currency: string;
  plan: string;
  status: string;
  confirmations: number;
  settledAt: string | null;
  expiresAt: string;
  createdAt: string;
};

type ActivityEvent = {
  id: string;
  type: string;
  severity: string;
  message: string;
  nodeLabel: string | null;
  clientEmail: string | null;
  sourceIp: string | null;
  createdAt: string;
};

async function fetchPayload<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { cache: "no-store" });
    if (!response.ok) return fallback;
    return (await response.json()) as T;
  } catch {
    return fallback;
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

function money(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function severityBadge(severity: string): string {
  if (severity === "error") return "red";
  if (severity === "warn") return "amber";
  if (severity === "info") return "blue";
  return "gray";
}

function statusBadge(status: string): string {
  if (["settled", "active", "online"].includes(status)) return "green";
  if (["pending", "reserved", "warn", "stale"].includes(status)) return "amber";
  if (["expired", "invalid", "error", "suspended", "exhausted"].includes(status)) return "red";
  return "gray";
}

function SlotBar({ used, free }: { used: number; free: number }) {
  const total = used + free;
  const pct = total > 0 ? Math.round((used / total) * 100) : 0;
  const color = pct < 50 ? "var(--d-green)" : pct < 80 ? "var(--d-amber)" : "var(--d-red)";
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
  const [nodesPayload, clientsPayload, poolsPayload, invoicesPayload, eventsPayload] = await Promise.all([
    fetchPayload<{ nodes: VpnNode[] }>("/vpn/nodes", { nodes: [] }),
    fetchPayload<{ clients: Client[] }>("/clients", { clients: [] }),
    fetchPayload<{ pools: IpPool[] }>("/ip-pools", { pools: [] }),
    fetchPayload<{ invoices: Invoice[] }>("/billing/invoices", { invoices: [] }),
    fetchPayload<{ events: ActivityEvent[] }>("/activity", { events: [] }),
  ]);

  const vpnNodes = nodesPayload.nodes;
  const clients = clientsPayload.clients;
  const pools = poolsPayload.pools;
  const invoices = invoicesPayload.invoices;
  const events = eventsPayload.events;

  const totalNodes = vpnNodes.length;
  const onlineNodes = vpnNodes.filter((node) => node.status === "online").length;
  const staleNodes = vpnNodes.filter((node) => node.status === "stale");
  const liveTunnels = vpnNodes.reduce((sum, node) => sum + node.connectedClients, 0);
  const slotCapacity = vpnNodes.reduce((sum, node) => sum + node.connectedClients + node.availableSlots, 0);
  const freeSlots = vpnNodes.reduce((sum, node) => sum + node.availableSlots, 0);
  const coveragePoints = new Set(vpnNodes.map((node) => `${node.countryCode}-${node.city}`)).size;

  const activeClients = clients.filter((client) => client.status === "active").length;
  const suspendedClients = clients.filter((client) => client.status === "suspended");
  const payingClients = clients.filter((client) => client.plan !== "free").length;
  const totalDevices = clients.reduce((sum, client) => sum + client.devices, 0);

  const totalAssignedIps = pools.reduce((sum, pool) => sum + pool.assignedIps, 0);
  const totalIps = pools.reduce((sum, pool) => sum + pool.totalIps, 0);
  const freeIps = totalIps - totalAssignedIps;
  const exhaustedPools = pools.filter((pool) => pool.status === "exhausted");
  const reservedPools = pools.filter((pool) => pool.status === "reserved").length;

  const settledRevenue = invoices
    .filter((invoice) => invoice.status === "settled")
    .reduce((sum, invoice) => sum + invoice.amountUsd, 0);
  const pendingRevenue = invoices
    .filter((invoice) => invoice.status === "pending")
    .reduce((sum, invoice) => sum + invoice.amountUsd, 0);
  const pendingInvoices = invoices.filter((invoice) => invoice.status === "pending");
  const expiredInvoices = invoices.filter((invoice) => invoice.status === "expired");

  const errorEvents = events.filter((event) => event.severity === "error").length;
  const warnEvents = events.filter((event) => event.severity === "warn").length;
  const recentEvents = events.slice(0, 6);

  const fleetSnapshot = [...vpnNodes]
    .sort((left, right) => {
      if (left.status !== right.status) return left.status === "stale" ? -1 : 1;
      return right.connectedClients - left.connectedClients;
    })
    .slice(0, 6);

  return (
    <>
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
          <span className={`dash-pill ${staleNodes.length > 0 || exhaustedPools.length > 0 || errorEvents > 0 ? "red" : "green"}`}>
            <span className="dash-pill-dot" />
            {staleNodes.length + exhaustedPools.length + errorEvents} active issues
          </span>
          <span className="dash-pill">
            {coveragePoints} exit regions
          </span>
          <span className="dash-pill green">
            <span className="dash-pill-dot" />
            {money(settledRevenue)} settled
          </span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-stats">
          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico green">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{onlineNodes}/{totalNodes || 0}</div>
            <div className="dash-stat-lbl">Fleet health</div>
            <div className="dash-stat-sub">{staleNodes.length} nodes missing heartbeat windows</div>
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
            <div className="dash-stat-val">{liveTunnels}</div>
            <div className="dash-stat-lbl">Live tunnels</div>
            <div className="dash-stat-sub">{activeClients} active accounts across {totalDevices} configured devices</div>
          </div>

          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico violet">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{freeIps}</div>
            <div className="dash-stat-lbl">Free IP headroom</div>
            <div className="dash-stat-sub">{reservedPools} reserved and {exhaustedPools.length} exhausted pools in rotation</div>
          </div>

          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico amber">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <rect x="1" y="4" width="22" height="16" rx="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{money(pendingRevenue)}</div>
            <div className="dash-stat-lbl">Pending revenue</div>
            <div className="dash-stat-sub">{pendingInvoices.length} pending and {expiredInvoices.length} expired invoices</div>
          </div>
        </div>

        <div className="dash-grid-2">
          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Network posture</h2>
                <p className="dash-card-desc">Use this to spot capacity pressure and unhealthy exit locations before customers feel it.</p>
              </div>
              <Link className="dash-btn" href="/dashboard/vpn-nodes">Open nodes</Link>
            </div>
            <div className="dash-card-body">
              <div className="dash-kv-list">
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Coverage</span>
                    <span className="dash-kv-value">{coveragePoints} city exits online</span>
                    <span className="dash-kv-note">Healthy geographic spread matters more than raw node count for a VPN brand.</span>
                  </div>
                  <div className="dash-kv-side">
                    <span className="d-badge blue">{totalNodes} nodes</span>
                  </div>
                </div>
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Tunnel occupancy</span>
                    <span className="dash-kv-value">{liveTunnels}/{slotCapacity || 0} slots in use</span>
                    <span className="dash-kv-note">Free slots left across the current node fleet.</span>
                  </div>
                  <div className="dash-kv-side">
                    <SlotBar used={liveTunnels} free={freeSlots} />
                  </div>
                </div>
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Address capacity</span>
                    <span className="dash-kv-value">{freeIps}/{totalIps || 0} IPs still free</span>
                    <span className="dash-kv-note">Pool exhaustion is one of the fastest ways to block new sessions.</span>
                  </div>
                  <div className="dash-kv-side">
                    <span className={`d-badge ${exhaustedPools.length > 0 ? "red" : "green"}`}>{exhaustedPools.length} exhausted</span>
                  </div>
                </div>
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Alert pressure</span>
                    <span className="dash-kv-value">{errorEvents + warnEvents} noteworthy events</span>
                    <span className="dash-kv-note">Control-plane warnings and node errors from recent activity.</span>
                  </div>
                  <div className="dash-kv-side">
                    <span className={`d-badge ${errorEvents > 0 ? "red" : warnEvents > 0 ? "amber" : "green"}`}>{errorEvents} errors</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Customers and revenue</h2>
                <p className="dash-card-desc">Support, fraud, billing, and churn signals should sit beside the infrastructure view.</p>
              </div>
              <Link className="dash-btn" href="/dashboard/billing">Open billing</Link>
            </div>
            <div className="dash-card-body">
              <div className="dash-kv-list">
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Paying base</span>
                    <span className="dash-kv-value">{payingClients} paying customers</span>
                    <span className="dash-kv-note">Track this against tunnel load to see revenue quality, not just volume.</span>
                  </div>
                  <div className="dash-kv-side">
                    <span className="d-badge violet">{clients.length} total</span>
                  </div>
                </div>
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Support risk</span>
                    <span className="dash-kv-value">{suspendedClients.length} suspended accounts</span>
                    <span className="dash-kv-note">Usually payment failure, abuse review, or manual support intervention.</span>
                  </div>
                  <div className="dash-kv-side">
                    <span className={`d-badge ${suspendedClients.length > 0 ? "red" : "green"}`}>{suspendedClients.length} flagged</span>
                  </div>
                </div>
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Revenue already landed</span>
                    <span className="dash-kv-value">{money(settledRevenue)} settled</span>
                    <span className="dash-kv-note">Collected invoice value visible to finance and support in one place.</span>
                  </div>
                  <div className="dash-kv-side">
                    <span className="d-badge green">cleared</span>
                  </div>
                </div>
                <div className="dash-kv">
                  <div className="dash-kv-copy">
                    <span className="dash-kv-label">Payment queue</span>
                    <span className="dash-kv-value">{pendingInvoices.length} invoices still pending</span>
                    <span className="dash-kv-note">Open payment flow that customer support will ask about first.</span>
                  </div>
                  <div className="dash-kv-side">
                    <span className={`d-badge ${expiredInvoices.length > 0 ? "amber" : "blue"}`}>{expiredInvoices.length} expired</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-grid-2">
          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Attention queue</h2>
                <p className="dash-card-desc">The handful of things an operator should act on first.</p>
              </div>
            </div>

            <div className="dash-list">
              {staleNodes.slice(0, 2).map((node) => (
                <div className="dash-list-item" key={node.id}>
                  <div className="dash-list-copy">
                    <span className="dash-list-title">{node.city}, {node.countryName}</span>
                    <span className="dash-list-meta">Node missed heartbeats. Check agent process, WireGuard health, or upstream reachability.</span>
                  </div>
                  <div className="dash-list-side">
                    <span className="d-badge red">stale</span>
                    <span className="dash-kv-mono">{node.publicIp}</span>
                  </div>
                </div>
              ))}

              {exhaustedPools.slice(0, 2).map((pool) => (
                <div className="dash-list-item" key={pool.id}>
                  <div className="dash-list-copy">
                    <span className="dash-list-title">{pool.region} pool exhausted</span>
                    <span className="dash-list-meta">{pool.cidr} has no free addresses left for new client assignments.</span>
                  </div>
                  <div className="dash-list-side">
                    <span className="d-badge red">add capacity</span>
                  </div>
                </div>
              ))}

              {expiredInvoices.slice(0, 1).map((invoice) => (
                <div className="dash-list-item" key={invoice.id}>
                  <div className="dash-list-copy">
                    <span className="dash-list-title">Expired invoice for {invoice.clientEmail}</span>
                    <span className="dash-list-meta">Follow up on payment UX or timing if this becomes a pattern.</span>
                  </div>
                  <div className="dash-list-side">
                    <span className="d-badge amber">expired</span>
                  </div>
                </div>
              ))}

              {suspendedClients.slice(0, 1).map((client) => (
                <div className="dash-list-item" key={client.id}>
                  <div className="dash-list-copy">
                    <span className="dash-list-title">{client.name} requires review</span>
                    <span className="dash-list-meta">Suspended customer account in {client.region}. Check billing, fraud, or abuse notes.</span>
                  </div>
                  <div className="dash-list-side">
                    <span className="d-badge red">support</span>
                  </div>
                </div>
              ))}

              {staleNodes.length === 0 && exhaustedPools.length === 0 && expiredInvoices.length === 0 && suspendedClients.length === 0 && (
                <div className="dash-list-item">
                  <div className="dash-list-copy">
                    <span className="dash-list-title">No urgent watchlist items</span>
                    <span className="dash-list-meta">Fleet, billing, and customer operations are currently in a quiet state.</span>
                  </div>
                  <div className="dash-list-side">
                    <span className="d-badge green">healthy</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Recent control plane activity</h2>
                <p className="dash-card-desc">Infrastructure and customer events worth scanning before you dive into the deeper pages.</p>
              </div>
              <Link className="dash-btn" href="/dashboard/activity">Open activity</Link>
            </div>

            <div className="dash-list">
              {recentEvents.map((event) => (
                <div className="dash-list-item" key={event.id}>
                  <div className="dash-list-copy">
                    <span className="dash-list-title">{event.message.replace(/^\[seed\]\s*/, "")}</span>
                    <span className="dash-list-meta">
                      {event.nodeLabel ?? "control plane"}
                      {event.clientEmail ? ` • ${event.clientEmail}` : ""}
                      {event.sourceIp ? ` • ${event.sourceIp}` : ""}
                    </span>
                  </div>
                  <div className="dash-list-side">
                    <span className={`d-badge ${severityBadge(event.severity)}`}>{event.severity}</span>
                    <span className="d-ago">{timeAgo(event.createdAt)}</span>
                  </div>
                </div>
              ))}

              {recentEvents.length === 0 && (
                <div className="dash-list-item">
                  <div className="dash-list-copy">
                    <span className="dash-list-title">No events available</span>
                    <span className="dash-list-meta">Recent node, enrollment, and customer activity will appear here.</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Fleet snapshot</h2>
              <p className="dash-card-desc">Prioritised by stale status first, then by node load, so the riskiest exits stay visible.</p>
            </div>
            <div className="dash-links">
              <Link className="dash-link-chip" href="/dashboard/vpn-nodes">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
                Nodes
              </Link>
              <Link className="dash-link-chip" href="/dashboard/ip-pools">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
                IP pools
              </Link>
              <Link className="dash-link-chip" href="/dashboard/clients">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
                Clients
              </Link>
            </div>
          </div>

          <div className="dash-table-wrap">
            {fleetSnapshot.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </div>
                <strong>No nodes enrolled yet</strong>
                <p>Bootstrap a node and it will appear here with load, status, and last heartbeat timing.</p>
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
                  {fleetSnapshot.map((node) => (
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
                      <td><span className="d-ver">v{node.agentVersion}</span></td>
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
