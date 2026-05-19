import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetchJson } from "../../../_lib/auth";
import { FlagImg } from "../../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../../components/Table";
import { ClientActions } from "./ClientActions";

export const metadata: Metadata = {
  title: "Client Overview",
};

type ClientOverview = {
  client: {
    accessEndsAt: string | null;
    devices: number;
    email: string;
    id: string;
    joinedAt: string;
    lastInvoiceBtcpayId: string | null;
    lastPaidAt: string | null;
    name: string;
    plan: string;
    region: string;
    status: string;
  };
  commercial: {
    pendingRevenueUsd: number;
    settledRevenueUsd: number;
    totalTransactions: number;
  };
  devices: Array<{
    createdAt: string;
    id: string;
    ipv4Address: string;
    lastConfigIssuedAt: string | null;
    lastSeenAt: string | null;
    name: string;
    node: {
      city: string;
      countryCode: string;
      hostname: string;
      publicIp: string;
    } | null;
    platform: string;
    pool: {
      cidr: string;
      name: string;
    } | null;
    publicKeyPreview: string;
    status: string;
  }>;
  events: Array<{
    clientEmail: string | null;
    createdAt: string;
    id: string;
    message: string;
    nodeLabel: string | null;
    severity: string;
    sourceIp: string | null;
    type: string;
  }>;
  passwordReset: {
    consumedAt: string | null;
    createdAt: string;
    expiresAt: string;
    requestedByEmail: string | null;
  } | null;
  session: {
    adminEvents30d: number;
    connectionEvents30d: number;
    disconnectEvents30d: number;
    exitRegions: string[];
    lastActivityAt: string | null;
    lastSignedInAt: string | null;
    registeredAccountEmail: string | null;
  };
  traffic: {
    activeDevices: number;
    provisionedDevices: number;
    suspendedDevices: number;
  };
  transactions: Array<{
    amountSats: number;
    amountUsd: number;
    btcpayId: string;
    confirmations: number;
    createdAt: string;
    currency: string;
    expiresAt: string;
    id: string;
    plan: string;
    provisionedAt: string | null;
    settledAt: string | null;
    status: string;
  }>;
};

const REGION_CC: Record<string, string> = {
  frankfurt: "de",
  london: "gb",
  "new york": "us",
  toronto: "ca",
  singapore: "sg",
  sydney: "au",
  paris: "fr",
  tokyo: "jp",
  amsterdam: "nl",
  berlin: "de",
  chicago: "us",
  dallas: "us",
  "los angeles": "us",
  miami: "us",
  montreal: "ca",
  seattle: "us",
  stockholm: "se",
  zurich: "ch",
  dubai: "ae",
  "hong kong": "hk",
  mumbai: "in",
  seoul: "kr",
  taipei: "tw",
  warsaw: "pl",
  madrid: "es",
  rome: "it",
  milan: "it",
  brussels: "be",
  vienna: "at",
  prague: "cz",
  budapest: "hu",
  oslo: "no",
  copenhagen: "dk",
  helsinki: "fi",
  lisbon: "pt",
  athens: "gr",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(iso: string | null) {
  if (!iso) return "—";

  return new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string | null) {
  if (!iso) return "—";

  return new Date(iso).toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function timeAgo(iso: string | null) {
  if (!iso) return "No recent activity";

  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86_400)}d ago`;
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    minimumFractionDigits: 2,
    style: "currency",
  }).format(usd);
}

function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function regionCode(region: string) {
  return REGION_CC[region.toLowerCase()] ?? "";
}

function formatExitRegion(value: string) {
  const [countryCode, ...cityParts] = value.split("-");
  const city = cityParts.join("-");

  if (!countryCode || !city) {
    return value;
  }

  return `${countryCode.toUpperCase()} · ${titleCase(city)}`;
}

function planBadge(plan: string) {
  if (plan === "enterprise") return <span className="badge badge-purple">Enterprise</span>;
  if (plan === "pro") return <span className="badge badge-accent">Pro</span>;
  return <span className="badge badge-gray">Free</span>;
}

function statusBadge(status: string) {
  if (status === "active") return <span className="badge badge-green">Active</span>;
  if (status === "suspended") return <span className="badge badge-red">Suspended</span>;
  return <span className="badge badge-gray">{titleCase(status)}</span>;
}

function severityBadge(severity: string) {
  if (severity === "error") return <span className="badge badge-red">Error</span>;
  if (severity === "warn") return <span className="badge badge-yellow">Warn</span>;
  return <span className="badge badge-blue">Info</span>;
}

function invoiceBadge(status: string) {
  if (status === "settled") return <span className="badge badge-green">Settled</span>;
  if (status === "pending") return <span className="badge badge-yellow">Pending</span>;
  if (status === "expired" || status === "invalid") {
    return <span className="badge badge-red">{titleCase(status)}</span>;
  }
  return <span className="badge badge-gray">{titleCase(status)}</span>;
}

function deviceBadge(status: string) {
  if (status === "active") return <span className="badge badge-green">Active</span>;
  if (status === "disabled") return <span className="badge badge-yellow">Disabled</span>;
  if (status === "revoked") return <span className="badge badge-red">Revoked</span>;
  return <span className="badge badge-gray">{titleCase(status)}</span>;
}

function displayId(id: string) {
  return `CLT-${id.slice(0, 8).toUpperCase()}`;
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="client-detail-row">
      <span className="client-detail-key">{label}</span>
      <span className="client-detail-value">{value}</span>
    </div>
  );
}

export default async function ClientOverviewPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const data = await apiFetchJson<ClientOverview | null>(`/clients/${clientId}/overview`, null);

  if (!data) {
    notFound();
  }

  const { client, commercial, devices, events, passwordReset, session, traffic, transactions } = data;
  const trafficHealth =
    traffic.provisionedDevices > 0
      ? Math.round((traffic.activeDevices / traffic.provisionedDevices) * 100)
      : 0;
  const accountCoverage = session.registeredAccountEmail ? "Registered" : "Missing account";

  return (
    <div className="app-content client-page">

      {/* ── Breadcrumb ── */}
      <nav className="client-nav">
        <Link href="/dashboard/clients" className="client-nav-back">
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          All Clients
        </Link>
        <span className="client-nav-sep">/</span>
        <span className="client-nav-current">{client.name}</span>
      </nav>

      {/* ── Compact banner ── */}
      <div className={`client-banner${client.status === "suspended" ? " client-banner--suspended" : ""}`}>
        <div className="client-banner-body">
          <div className="client-avatar-xl">{initials(client.name)}</div>
          <div className="client-banner-info">
            <div className="client-banner-id">{displayId(client.id)}</div>
            <h1 className="client-banner-name">{client.name}</h1>
            <div className="client-banner-meta">
              <span>{client.email}</span>
              <span className="client-meta-dot" />
              <span>Joined {formatDate(client.joinedAt)}</span>
              <span className="client-meta-dot" />
              <span>Last active {timeAgo(session.lastActivityAt)}</span>
            </div>
            <div className="client-banner-badges">
              {planBadge(client.plan)}
              {statusBadge(client.status)}
              {client.region ? (
                <span className="badge badge-gray client-region-badge">
                  <FlagImg cc={regionCode(client.region)} size={16} />
                  {titleCase(client.region)}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <ClientActions
          initialClient={{
            id: client.id,
            name: client.name,
            email: client.email,
            region: client.region,
            plan: client.plan,
            status: client.status,
          }}
        />
      </div>

      {/* ── Metrics strip ── */}
      <div className="client-metrics-strip">
        <div className="client-metric-chip">
          <div className="client-metric-chip-value">{trafficHealth}%</div>
          <div className="client-metric-chip-label">Traffic health</div>
        </div>
        <div className="client-metric-sep" />
        <div className="client-metric-chip">
          <div className="client-metric-chip-value">{traffic.provisionedDevices}</div>
          <div className="client-metric-chip-label">Devices</div>
        </div>
        <div className="client-metric-sep" />
        <div className="client-metric-chip">
          <div className="client-metric-chip-value">{session.connectionEvents30d}</div>
          <div className="client-metric-chip-label">30-day sessions</div>
        </div>
        <div className="client-metric-sep" />
        <div className="client-metric-chip">
          <div className="client-metric-chip-value client-metric-chip-value--green">{money(commercial.settledRevenueUsd)}</div>
          <div className="client-metric-chip-label">Settled revenue</div>
        </div>
      </div>

      {/* ── Activity & Billing ── */}
      <div className="client-subnav-grid">
        <Link href={`/dashboard/clients/${clientId}/activity`} className="client-subnav-card">
          <div className="client-subnav-icon client-subnav-icon--activity">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h4a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="client-subnav-body">
            <div className="client-subnav-title">Activity log</div>
            <div className="client-subnav-sub">
              {session.connectionEvents30d + session.adminEvents30d > 0
                ? `${session.connectionEvents30d} connection event${session.connectionEvents30d !== 1 ? "s" : ""} · ${session.adminEvents30d} admin event${session.adminEvents30d !== 1 ? "s" : ""} in the last 30 days`
                : "No activity recorded yet"}
            </div>
            <span className="client-subnav-cta">View full log</span>
          </div>
          <svg className="client-subnav-arrow" width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
          </svg>
        </Link>

        <Link href={`/dashboard/clients/${clientId}/billing`} className="client-subnav-card">
          <div className="client-subnav-icon client-subnav-icon--billing">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
              <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="client-subnav-body">
            <div className="client-subnav-title">Billing history</div>
            <div className="client-subnav-sub">
              {commercial.totalTransactions > 0
                ? `${commercial.totalTransactions} invoice${commercial.totalTransactions !== 1 ? "s" : ""} · ${money(commercial.settledRevenueUsd)} settled · ${money(commercial.pendingRevenueUsd)} pending`
                : "No invoices on record"}
            </div>
            <span className="client-subnav-cta">View invoices</span>
          </div>
          <svg className="client-subnav-arrow" width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
          </svg>
        </Link>
      </div>

      {/* ── Account & operational details ── */}
      <section className="grid-2 client-summary-grid">
        <article className="card">
          <div className="card-hdr">
            <div className="card-title">Account details</div>
          </div>
          <div className="card-body client-detail-stack">
            <DetailRow label="Client ID"        value={<span className="client-mono">{displayId(client.id)}</span>} />
            <DetailRow label="Region"            value={titleCase(client.region || "Unassigned")} />
            <DetailRow label="Access ends"       value={formatDate(client.accessEndsAt)} />
            <DetailRow label="Last payment"      value={formatDate(client.lastPaidAt)} />
            <DetailRow label="Last signed in"    value={formatDateTime(session.lastSignedInAt)} />
            <DetailRow label="Linked account"    value={session.registeredAccountEmail ?? <span style={{ color: "var(--text-4)" }}>No account linked</span>} />
            <DetailRow label="Password reset"    value={passwordReset ? `Requested ${timeAgo(passwordReset.createdAt)}` : <span style={{ color: "var(--text-4)" }}>No recent request</span>} />
          </div>
        </article>

        <article className="card">
          <div className="card-hdr">
            <div className="card-title">Operational summary</div>
          </div>
          <div className="card-body">
            <div className="client-pill-grid">
              <div className="client-pill-card">
                <div className="client-pill-label">Provisioned</div>
                <div className="client-pill-value">{traffic.provisionedDevices}</div>
              </div>
              <div className="client-pill-card">
                <div className="client-pill-label">Active devices</div>
                <div className="client-pill-value">{traffic.activeDevices}</div>
              </div>
              <div className="client-pill-card">
                <div className="client-pill-label">Suspended</div>
                <div className="client-pill-value">{traffic.suspendedDevices}</div>
              </div>
              <div className="client-pill-card">
                <div className="client-pill-label">Pending revenue</div>
                <div className="client-pill-value client-pill-value--small">{money(commercial.pendingRevenueUsd)}</div>
              </div>
              <div className="client-pill-card">
                <div className="client-pill-label">Admin events (30d)</div>
                <div className="client-pill-value client-pill-value--small">{session.adminEvents30d}</div>
              </div>
              <div className="client-pill-card">
                <div className="client-pill-label">Last activity</div>
                <div className="client-pill-value client-pill-value--small">{timeAgo(session.lastActivityAt)}</div>
              </div>
            </div>
            {session.exitRegions.length > 0 && (
              <div className="client-note">
                <div className="client-note-title">Exit regions — last 30 days</div>
                <div className="client-chip-row">
                  {session.exitRegions.map((region) => (
                    <span key={region} className="badge badge-gray">{formatExitRegion(region)}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </section>

      {/* ── Devices ── */}
      <div className="client-section-hdr">
        <div className="client-section-title">
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.804A1 1 0 0113 18H7a1 1 0 01-.707-1.707l.804-.804L7.22 15H5a2 2 0 01-2-2V5zm5.771 7H5V5h10v7H8.771z" clipRule="evenodd" />
          </svg>
          Provisioned devices
        </div>
        <div className="client-section-meta">{traffic.activeDevices} active · {traffic.provisionedDevices} total</div>
      </div>

      <section className="card">
        <Table>
          <thead>
            <tr>
              <Th>Device</Th>
              <Th>Status</Th>
              <Th>Exit node</Th>
              <Th>Pool</Th>
              <Th>IPv4</Th>
              <Th>Last seen</Th>
              <Th>Issued</Th>
            </tr>
          </thead>
          <tbody>
            {devices.length === 0 ? (
              <TableEmpty colSpan={7} title="No devices provisioned" sub="This client has not issued any WireGuard peers yet." />
            ) : (
              devices.map((device) => (
                <Tr key={device.id}>
                  <Td>
                    <div className="client-table-primary">{device.name}</div>
                    <div className="client-table-sub">{titleCase(device.platform)} · {device.publicKeyPreview}</div>
                  </Td>
                  <Td>{deviceBadge(device.status)}</Td>
                  <Td>
                    {device.node ? (
                      <div>
                        <div className="client-table-primary client-node-inline">
                          <FlagImg cc={device.node.countryCode} size={16} />
                          <span>{titleCase(device.node.city)}</span>
                        </div>
                        <div className="client-table-sub">{device.node.publicIp}</div>
                      </div>
                    ) : (
                      <span className="tbl-td--muted">Unassigned</span>
                    )}
                  </Td>
                  <Td>
                    {device.pool ? (
                      <div>
                        <div className="client-table-primary">{device.pool.name}</div>
                        <div className="client-table-sub">{device.pool.cidr}</div>
                      </div>
                    ) : (
                      <span className="tbl-td--muted">—</span>
                    )}
                  </Td>
                  <Td variant="mono">{device.ipv4Address}</Td>
                  <Td variant="muted">{formatDateTime(device.lastSeenAt)}</Td>
                  <Td variant="muted">{formatDateTime(device.lastConfigIssuedAt)}</Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

