import type { Metadata } from "next";
import Link from "next/link";
import { apiFetchJson } from "../_lib/auth";
import { FlagImg } from "../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../components/Table";

export const metadata: Metadata = {
  title: "Overview",
};

type Node = {
  id: string;
  city: string;
  countryCode: string;
  countryName: string;
  publicIp: string;
  adminState: string;
  availableSlots: number;
  connectedClients: number;
  packetLossPct: number | null;
  rxMbps: number | null;
  txMbps: number | null;
  lastSeenAt: string;
  cpuLoadPct: number | null;
  memoryUsedPct: number | null;
  latencyMs: number | null;
};

type Client = {
  id: string;
  name: string;
  email: string;
  plan: string;
  status: string;
  devices: number;
  accessEndsAt: string | null;
};

type Invoice = {
  id: string;
  status: string;
  amountUsd: number;
  amountSats: string;
};

type Pool = {
  id: string;
  name: string;
  cidr: string;
  countryCode: string;
  region: string;
  status: string;
  assignedIps: number;
  totalIps: number;
};

type Event = {
  id: string;
  type: string;
  severity: string;
  message: string;
  createdAt: string;
  clientEmail: string | null;
  nodeLabel: string | null;
};

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function nodeStaleness(lastSeenAt: string): "online" | "stale" | "offline" {
  const secs = (Date.now() - new Date(lastSeenAt).getTime()) / 1000;
  if (secs < 90) return "online";
  if (secs < 600) return "stale";
  return "offline";
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(usd);
}

function severityDot(s: string) {
  if (s === "error") return <span className="dot dot-red" />;
  if (s === "warn") return <span className="dot dot-yellow" />;
  return <span className="dot dot-green" />;
}

export default async function DashboardPage() {
  const [nodes, clients, invoices, pools, activity] = await Promise.all([
    apiFetchJson<{ nodes: Node[] }>("/vpn/nodes", { nodes: [] }),
    apiFetchJson<{ clients: Client[] }>("/clients", { clients: [] }),
    apiFetchJson<{ invoices: Invoice[] }>("/billing/invoices", { invoices: [] }),
    apiFetchJson<{ pools: Pool[] }>("/ip-pools", { pools: [] }),
    apiFetchJson<{ events: Event[] }>("/activity", { events: [] }),
  ]);

  const nodeList = nodes.nodes;
  const clientList = clients.clients;
  const invoiceList = invoices.invoices;
  const poolList = pools.pools;
  const eventList = activity.events.slice(0, 8);

  // Compute stats
  const onlineNodes = nodeList.filter((n) => nodeStaleness(n.lastSeenAt) === "online").length;
  const staleNodes = nodeList.filter((n) => nodeStaleness(n.lastSeenAt) === "stale").length;
  const totalSlots = nodeList.reduce((s, n) => s + n.availableSlots, 0);
  const usedSlots = nodeList.reduce((s, n) => s + n.connectedClients, 0);
  const totalCapacity = totalSlots + usedSlots;
  const capacityPct = totalCapacity > 0 ? Math.round((usedSlots / totalCapacity) * 100) : 0;
  const serviceReadyNodes = nodeList.filter(
    (n) => nodeStaleness(n.lastSeenAt) === "online" && n.adminState === "active",
  ).length;
  const fleetReadiness = nodeList.length > 0 ? Math.round((serviceReadyNodes / nodeList.length) * 100) : 0;
  const exitRegions = new Set(nodeList.map((n) => n.countryCode)).size;
  const rxMbps = nodeList.reduce((s, n) => s + (n.rxMbps ?? 0), 0);
  const txMbps = nodeList.reduce((s, n) => s + (n.txMbps ?? 0), 0);
  const packetLossSamples = nodeList.filter((n) => n.packetLossPct !== null);
  const avgPacketLoss =
    packetLossSamples.length > 0
      ? packetLossSamples.reduce((s, n) => s + (n.packetLossPct ?? 0), 0) / packetLossSamples.length
      : null;
  const activeClients = clientList.filter((c) => c.status === "active").length;
  const suspended = clientList.filter((c) => c.status === "suspended").length;
  const settledRevenue = invoiceList
    .filter((i) => i.status === "settled")
    .reduce((s, i) => s + Number(i.amountUsd), 0);
  const pendingInvoices = invoiceList.filter((i) => i.status === "pending").length;
  const activePools = poolList.filter((p) => p.status === "active").length;
  const totalPoolIps = poolList.reduce((s, p) => s + p.totalIps, 0);
  const usedPoolIps = poolList.reduce((s, p) => s + p.assignedIps, 0);
  const ipHeadroom =
    totalPoolIps > 0 ? Math.round(((totalPoolIps - usedPoolIps) / totalPoolIps) * 100) : 0;

  // Plan breakdown
  const planCounts = { free: 0, pro: 0, enterprise: 0 };
  for (const c of clientList) {
    if (c.plan === "enterprise") planCounts.enterprise++;
    else if (c.plan === "pro") planCounts.pro++;
    else planCounts.free++;
  }

  // Clients expiring in next 7 days
  const soon = Date.now() + 7 * 86400000;
  const expiringClients = clientList.filter((c) => {
    if (!c.accessEndsAt) return false;
    const exp = new Date(c.accessEndsAt).getTime();
    return exp > Date.now() && exp < soon;
  }).length;

  // Avg CPU across nodes with data
  const nodesWithCpu = nodeList.filter((n) => n.cpuLoadPct !== null);
  const avgCpu =
    nodesWithCpu.length > 0
      ? Math.round(nodesWithCpu.reduce((s, n) => s + (n.cpuLoadPct ?? 0), 0) / nodesWithCpu.length)
      : null;

  // Attention items
  const attentionItems: { text: string; href: string; type: "warn" | "error" | "info" }[] = [];
  if (staleNodes > 0)
    attentionItems.push({
      text: `${staleNodes} node${staleNodes > 1 ? "s" : ""} stale`,
      href: "/dashboard/vpn-nodes",
      type: "warn",
    });
  const drainNodes = nodeList.filter(
    (n) => n.adminState === "draining" || n.adminState === "disabled",
  ).length;
  if (drainNodes > 0)
    attentionItems.push({
      text: `${drainNodes} node${drainNodes > 1 ? "s" : ""} not serving`,
      href: "/dashboard/vpn-nodes",
      type: "warn",
    });
  const exhaustedPools = poolList.filter((p) => p.status === "exhausted").length;
  if (exhaustedPools > 0)
    attentionItems.push({
      text: `${exhaustedPools} IP pool${exhaustedPools > 1 ? "s" : ""} exhausted`,
      href: "/dashboard/vpn-nodes",
      type: "error",
    });
  if (pendingInvoices > 0)
    attentionItems.push({
      text: `${pendingInvoices} invoice${pendingInvoices > 1 ? "s" : ""} pending`,
      href: "/dashboard/clients",
      type: "info",
    });
  if (suspended > 0)
    attentionItems.push({
      text: `${suspended} client${suspended > 1 ? "s" : ""} suspended`,
      href: "/dashboard/clients",
      type: "warn",
    });
  if (expiringClients > 0)
    attentionItems.push({
      text: `${expiringClients} client access expiring in 7 days`,
      href: "/dashboard/clients",
      type: "warn",
    });

  // Top nodes for fleet snapshot
  const fleetNodes = nodeList
    .slice()
    .sort((a, b) => {
      const sa = nodeStaleness(a.lastSeenAt);
      const sb = nodeStaleness(b.lastSeenAt);
      const order = { stale: 0, offline: 1, online: 2 };
      return order[sa] - order[sb];
    })
    .slice(0, 6);

  return (
    <>
      <div className="app-content">
        <div className="page-hdr">
          <div>
            <div className="page-title">VPN provider operations</div>
            <div className="page-sub">
              WireGuard fleet health, subscriber access, address pools, and billing readiness.
            </div>
          </div>
          <div className="page-actions">
            <Link href="/dashboard/vpn-nodes" className="btn btn-primary btn-sm">
              Enroll node
            </Link>
            <Link href="/dashboard/clients" className="btn btn-secondary btn-sm">
              Review customers
            </Link>
          </div>
        </div>

        {/* Stat cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Service-ready nodes</div>
            <div
              className="stat-value"
              style={{ color: fleetReadiness < 80 ? "var(--yellow)" : "var(--green)" }}
            >
              {serviceReadyNodes}/{nodeList.length}
            </div>
            <div className="stat-sub">
              {fleetReadiness}% ready · {exitRegions} exit region{exitRegions !== 1 ? "s" : ""}
            </div>
            <div className="stat-icon" style={{ background: "var(--green-bg)" }}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="var(--green)"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M2 5a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm14 1a1 1 0 11-2 0 1 1 0 012 0zM2 13a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2zm14 1a1 1 0 11-2 0 1 1 0 012 0z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Live tunnels</div>
            <div className="stat-value">{usedSlots}</div>
            <div className="stat-sub">
              {totalSlots} slots free · {capacityPct}% capacity used
            </div>
            <div className="stat-icon" style={{ background: "var(--accent-bg)" }}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="var(--accent)"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">IP headroom</div>
            <div
              className="stat-value"
              style={{
                color:
                  ipHeadroom < 20
                    ? "var(--red)"
                    : ipHeadroom < 40
                      ? "var(--yellow)"
                      : "var(--text-1)",
              }}
            >
              {ipHeadroom}%
            </div>
            <div className="stat-sub">
              {activePools} active pool{activePools !== 1 ? "s" : ""} · {totalPoolIps - usedPoolIps}{" "}
              IPs free
            </div>
            <div className="stat-icon" style={{ background: "var(--blue-bg)" }}>
              <svg width="16" height="16" viewBox="0 0 20 20" fill="var(--blue)" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Settled revenue</div>
            <div className="stat-value">{money(settledRevenue)}</div>
            <div className="stat-sub">
              {pendingInvoices} invoice{pendingInvoices !== 1 ? "s" : ""} pending · {activeClients}{" "}
              active clients
            </div>
            <div className="stat-icon" style={{ background: "var(--yellow-bg)" }}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="var(--yellow)"
                aria-hidden="true"
              >
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Traffic now</div>
            <div
              className="stat-value"
              style={{ fontSize: 24 }}
            >
              {(rxMbps + txMbps).toFixed(1)}
            </div>
            <div className="stat-sub">
              Mbps total · loss {avgPacketLoss === null ? "n/a" : `${avgPacketLoss.toFixed(2)}%`}
            </div>
            <div className="stat-icon" style={{ background: "var(--purple-bg)" }}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="var(--purple)"
                aria-hidden="true"
              >
                <path d="M3 12a1 1 0 011-1h3.586l2-2H8a1 1 0 110-2h4a1 1 0 011 1v4a1 1 0 11-2 0v-1.586l-2.293 2.293A1 1 0 018 13H4a1 1 0 01-1-1z" />
                <path d="M17 8a1 1 0 01-1 1h-3.586l-2 2H12a1 1 0 110 2H8a1 1 0 01-1-1V8a1 1 0 112 0v1.586l2.293-2.293A1 1 0 0112 7h4a1 1 0 011 1z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Main 3-column grid */}
        <div className="grid-3" style={{ marginBottom: 20 }}>
          {/* Fleet snapshot */}
          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-title">Fleet snapshot</div>
                <div className="card-sub">Top nodes by health priority</div>
              </div>
              <Link href="/dashboard/vpn-nodes" className="btn btn-ghost btn-xs">
                View all →
              </Link>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Location</Th>
                  <Th>Status</Th>
                  <Th>Clients</Th>
                  <Th>Last seen</Th>
                </tr>
              </thead>
              <tbody>
                {fleetNodes.length === 0 && <TableEmpty colSpan={4} title="No nodes enrolled" />}
                {fleetNodes.map((n) => {
                  const status = nodeStaleness(n.lastSeenAt);
                  return (
                    <Tr key={n.id}>
                      <Td variant="primary">
                        <Link
                          href={`/dashboard/vpn-nodes/${n.id}`}
                          style={{
                            color: "inherit",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            textDecoration: "none",
                          }}
                        >
                          <FlagImg cc={n.countryCode} /> {n.city}
                        </Link>
                      </Td>
                      <Td>
                        {status === "online" && <span className="badge badge-green">Online</span>}
                        {status === "stale" && <span className="badge badge-yellow">Stale</span>}
                        {status === "offline" && <span className="badge badge-red">Offline</span>}
                      </Td>
                      <Td variant="mono">
                        {n.connectedClients}/{n.availableSlots + n.connectedClients}
                      </Td>
                      <Td variant="muted">{timeAgo(n.lastSeenAt)}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </div>

          {/* IP Pool utilization */}
          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-title">IP pools</div>
                <div className="card-sub">Address pool utilization</div>
              </div>
              <Link href="/dashboard/vpn-nodes" className="btn btn-ghost btn-xs">
                View all →
              </Link>
            </div>
            <div className="card-body">
              {poolList.length === 0 && (
                <p style={{ color: "var(--text-3)", fontSize: 13 }}>No IP pools configured.</p>
              )}
              {poolList.slice(0, 7).map((p) => {
                const pct = p.totalIps > 0 ? Math.round((p.assignedIps / p.totalIps) * 100) : 0;
                const colorVar =
                  p.status === "exhausted"
                    ? "var(--red)"
                    : pct > 80
                      ? "var(--yellow)"
                      : "var(--text-3)";
                return (
                  <div key={p.id} style={{ marginBottom: 12 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: 12,
                        marginBottom: 5,
                      }}
                    >
                      <span
                        style={{
                          color: "var(--text-2)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <FlagImg cc={p.countryCode} />
                        {p.region || p.name}
                      </span>
                      <span
                        style={{
                          color: colorVar,
                          fontVariantNumeric: "tabular-nums",
                          fontFamily: "var(--font-mono)",
                          fontSize: 11,
                        }}
                      >
                        {p.assignedIps}/{p.totalIps}
                      </span>
                    </div>
                    <div className="cap-track" style={{ height: 4 }}>
                      <div
                        className={`cap-fill ${pct > 90 ? "bad" : pct > 70 ? "warn" : "good"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Client distribution */}
          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-title">Client distribution</div>
                <div className="card-sub">Plan breakdown & billing</div>
              </div>
              <Link href="/dashboard/clients" className="btn btn-ghost btn-xs">
                View all →
              </Link>
            </div>
            <div className="card-body">
              <div style={{ marginBottom: 18 }}>
                {(
                  [
                    { label: "Enterprise", count: planCounts.enterprise, color: "var(--purple)" },
                    { label: "Pro", count: planCounts.pro, color: "var(--accent)" },
                    { label: "Free", count: planCounts.free, color: "var(--text-3)" },
                  ] as const
                ).map((p) => (
                  <div key={p.label} style={{ marginBottom: 10 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ color: p.color, fontWeight: 600 }}>{p.label}</span>
                      <span
                        style={{
                          color: "var(--text-3)",
                          fontFamily: "var(--font-mono)",
                          fontSize: 11,
                        }}
                      >
                        {p.count}
                      </span>
                    </div>
                    <div className="cap-track" style={{ height: 4 }}>
                      <div
                        className="cap-fill neutral"
                        style={{
                          width:
                            clientList.length > 0
                              ? `${(p.count / clientList.length) * 100}%`
                              : "0%",
                          background: p.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="kv-list">
                <div className="kv-row">
                  <span className="kv-key">Active clients</span>
                  <span className="kv-val" style={{ color: "var(--green)" }}>
                    {activeClients}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Suspended</span>
                  <span
                    className="kv-val"
                    style={{ color: suspended > 0 ? "var(--red)" : "var(--text-3)" }}
                  >
                    {suspended}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Settled revenue</span>
                  <span className="kv-val">{money(settledRevenue)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Pending invoices</span>
                  <span
                    className="kv-val"
                    style={{ color: pendingInvoices > 0 ? "var(--yellow)" : undefined }}
                  >
                    {pendingInvoices}
                  </span>
                </div>
                {avgCpu !== null && (
                  <div className="kv-row">
                    <span className="kv-key">Avg node CPU</span>
                    <span
                      className="kv-val"
                      style={{
                        color:
                          avgCpu > 80 ? "var(--red)" : avgCpu > 60 ? "var(--yellow)" : undefined,
                      }}
                    >
                      {avgCpu}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2">
          {/* Attention queue */}
          <div className="card">
            <div className="card-hdr">
              <div className="card-title">Needs attention</div>
              {attentionItems.length === 0 && <span className="badge badge-green">All clear</span>}
            </div>
            <div className="card-body">
              {attentionItems.length === 0 ? (
                <div style={{ color: "var(--text-3)", fontSize: 13 }}>
                  No outstanding issues — fleet is healthy.
                </div>
              ) : (
                attentionItems.map((item, i) => (
                  <div className="attn-row" key={item.href + item.text}>
                    <span
                      className={`dot dot-${item.type === "error" ? "red" : item.type === "warn" ? "yellow" : "blue"}`}
                    />
                    <Link href={item.href}>{item.text}</Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent activity */}
          <div className="card">
            <div className="card-hdr">
              <div className="card-title">Recent activity</div>
              <Link href="/dashboard/activity" className="btn btn-ghost btn-xs">
                View all →
              </Link>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th width={16} />
                  <Th>Message</Th>
                  <Th>Time</Th>
                </tr>
              </thead>
              <tbody>
                {eventList.length === 0 && <TableEmpty colSpan={3} title="No events" />}
                {eventList.map((ev) => (
                  <Tr key={ev.id}>
                    <Td style={{ paddingRight: 0 }}>{severityDot(ev.severity)}</Td>
                    <Td variant="primary" style={{ maxWidth: 220 }}>
                      <span className="truncate" style={{ display: "block" }}>
                        {ev.message}
                      </span>
                    </Td>
                    <Td variant="muted">{timeAgo(ev.createdAt)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </div>
      </div>
    </>
  );
}
