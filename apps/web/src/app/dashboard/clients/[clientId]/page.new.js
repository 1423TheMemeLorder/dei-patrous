const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, 'page.tsx');

const content = `import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetchJson } from "../../../_lib/auth";
import { FlagImg } from "../../../components/FlagImg";
import { MutationActionButton } from "../../components/TableActions";
import { Table, Td, Th, TableEmpty, Tr } from "../../../components/Table";

export const metadata: Metadata = {
  title: "Client",
};

type ClientOverview = {
  client: {
    id: string;
    name: string;
    email: string;
    plan: string;
    status: string;
    region: string;
    devices: number;
    accessEndsAt: string | null;
    lastPaidAt: string | null;
    joinedAt: string;
    lastInvoiceBtcpayId: string | null;
  };
  commercial: {
    settledRevenueUsd: number;
    pendingRevenueUsd: number;
    totalTransactions: number;
  };
  devices: Array<{
    id: string;
    name: string;
    platform: string;
    status: string;
    ipv4Address: string;
    publicKeyPreview: string;
    lastConfigIssuedAt: string | null;
    lastSeenAt: string | null;
    createdAt: string;
    node: { city: string; countryCode: string; hostname: string; publicIp: string } | null;
    pool: { name: string; cidr: string } | null;
  }>;
  events: Array<{
    id: string;
    type: string;
    severity: string;
    message: string;
    createdAt: string;
    sourceIp: string | null;
    nodeLabel: string | null;
    clientEmail: string | null;
  }>;
  passwordReset: {
    consumedAt: string | null;
    createdAt: string;
    expiresAt: string;
    requestedByEmail: string;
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
    id: string;
    btcpayId: string;
    status: string;
    plan: string;
    amountUsd: number;
    amountSats: number;
    confirmations: number;
    settledAt: string | null;
    createdAt: string;
  }>;
};

const REGION_CC: Record<string, string> = {
  frankfurt: "de", london: "gb", "new york": "us", toronto: "ca",
  singapore: "sg", sydney: "au", paris: "fr", tokyo: "jp",
  amsterdam: "nl", berlin: "de", chicago: "us", dallas: "us",
  "los angeles": "us", miami: "us", montreal: "ca", seattle: "us",
  stockholm: "se", zurich: "ch", dubai: "ae", "hong kong": "hk",
  mumbai: "in", seoul: "kr", taipei: "tw", warsaw: "pl",
  madrid: "es", rome: "it", milan: "it", brussels: "be",
  vienna: "at", prague: "cz", budapest: "hu", oslo: "no",
  copenhagen: "dk", helsinki: "fi", lisbon: "pt", athens: "gr",
};

function regionCC(region: string): string {
  return REGION_CC[region.toLowerCase()] ?? "";
}

function fmt(iso: string | null) {
  if (!iso) return "\\u2014";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtTime(iso: string | null) {
  if (!iso) return "\\u2014";
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function timeAgo(iso: string | null) {
  if (!iso) return "\\u2014";
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return \`\${diff}s ago\`;
  if (diff < 3600) return \`\${Math.floor(diff / 60)}m ago\`;
  if (diff < 86400) return \`\${Math.floor(diff / 3600)}h ago\`;
  return \`\${Math.floor(diff / 86400)}d ago\`;
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(Number(usd) || 0);
}

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

function daysUntil(iso: string | null) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

const PLATFORM_ICON: Record<string, string> = {
  windows: "Win", macos: "Mac", linux: "Lnx", android: "And", ios: "iOS", router: "Rtr",
};

const SEVERITY_COLOR: Record<string, string> = {
  error: "var(--red)", warn: "var(--yellow)", info: "var(--blue)", debug: "var(--text-4)",
};

export default async function ClientDetailPage({
  params,
}: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const data = await apiFetchJson<ClientOverview | null>(\`/clients/\${clientId}/overview\`, null);
  if (!data) notFound();

  const { client, commercial, devices, events, session, traffic, transactions } = data;

  const days = daysUntil(client.accessEndsAt);
  const errorEvents = events.filter((e) => e.severity === "error");
  const warnEvents = events.filter((e) => e.severity === "warn");
  const hasDisruption = errorEvents.length > 0;

  const planBadge =
    client.plan === "enterprise" ? <span className="badge badge-purple">Enterprise</span>
    : client.plan === "pro" ? <span className="badge badge-accent">Pro</span>
    : <span className="badge badge-gray">Free</span>;

  const statusBadge =
    client.status === "active"
      ? <span className="badge badge-green"><span className="dot dot-green" style={{ marginRight: 3 }} />Active</span>
      : <span className="badge badge-red"><span className="dot dot-red" style={{ marginRight: 3 }} />Suspended</span>;

  const accessBadge = days !== null
    ? days <= 0
      ? <span className="badge badge-red">Expired</span>
      : days <= 7
      ? <span className="badge badge-yellow">{days}d left</span>
      : <span className="badge badge-green">{days}d left</span>
    : null;

  return (
    <div className="app-content">
      <div className="page-hdr">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            className="avatar"
            style={{
              width: 52, height: 52, fontSize: 18, borderRadius: 14,
              background: "linear-gradient(145deg, rgba(14,165,233,0.9), rgba(129,140,248,0.92))",
              color: "#fff", border: "none", fontWeight: 700,
            }}
          >
            {initials(client.name)}
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div className="page-title">{client.name}</div>
              {statusBadge}
              {planBadge}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
              <div className="page-sub" style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>
                {client.email}
              </div>
              {client.region && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--text-3)" }}>
                  <FlagImg cc={regionCC(client.region)} size={14} />
                  {client.region}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="page-actions">
          <MutationActionButton
            action="send-reset-email"
            url={\`/api/admin/clients/\${client.id}\`}
            label="Send password reset"
            variant="ghost"
          />
          {client.status === "active" ? (
            <MutationActionButton
              action="suspend"
              url={\`/api/admin/clients/\${client.id}\`}
              label="Suspend"
              variant="danger"
              confirm={\`Suspend \${client.name}? They won't be able to sign in.\`}
            />
          ) : (
            <MutationActionButton
              action="reactivate"
              url={\`/api/admin/clients/\${client.id}\`}
              label="Reactivate"
              variant="success"
            />
          )}
        </div>
      </div>

      {hasDisruption && (
        <div
          className="alert alert-error"
          style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 20 }}
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" style={{ flexShrink: 0, marginTop: 1 }}>
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              Service disruption detected \\u2014 {errorEvents.length} error event{errorEvents.length !== 1 ? "s" : ""}
              {warnEvents.length > 0 && \`, \${warnEvents.length} warning\${warnEvents.length !== 1 ? "s" : ""}\`}
            </div>
            <div style={{ fontSize: 12.5, opacity: 0.85, lineHeight: 1.5 }}>
              {errorEvents[0]?.message ?? "Review the activity log below for details."}
            </div>
          </div>
        </div>
      )}

      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(5, 1fr)", marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">Settled revenue</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{money(commercial.settledRevenueUsd)}</div>
          {commercial.pendingRevenueUsd > 0 && (
            <div className="stat-sub">{money(commercial.pendingRevenueUsd)} pending</div>
          )}
        </div>
        <div className="stat-card">
          <div className="stat-label">Connections (30d)</div>
          <div className="stat-value">{session.connectionEvents30d}</div>
          <div className="stat-sub">{session.disconnectEvents30d} disconnects</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active devices</div>
          <div className="stat-value">{traffic.activeDevices}</div>
          <div className="stat-sub">{traffic.provisionedDevices} provisioned</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Transactions</div>
          <div className="stat-value">{commercial.totalTransactions}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Access</div>
          <div className="stat-value" style={{ fontSize: 18, marginTop: 10 }}>
            {accessBadge ?? <span style={{ fontSize: 14, color: "var(--text-3)" }}>Unlimited</span>}
          </div>
          <div className="stat-sub">{fmt(client.accessEndsAt)}</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Account details</div>
          </div>
          <div className="card-body">
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Full name</span>
                <span className="kv-val">{client.name}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Email</span>
                <span className="kv-val" style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>
                  {client.email}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Account email</span>
                <span className="kv-val" style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>
                  {session.registeredAccountEmail ?? <span style={{ color: "var(--text-3)" }}>\\u2014</span>}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Plan</span>
                <span className="kv-val">{planBadge}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Status</span>
                <span className="kv-val">{statusBadge}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Region</span>
                <span className="kv-val">
                  {client.region ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <FlagImg cc={regionCC(client.region)} size={16} />
                      {client.region}
                    </span>
                  ) : "\\u2014"}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Joined</span>
                <span className="kv-val">{fmt(client.joinedAt)}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Access until</span>
                <span className="kv-val">
                  {fmt(client.accessEndsAt)}
                  {accessBadge && <span style={{ marginLeft: 8 }}>{accessBadge}</span>}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Last paid</span>
                <span className="kv-val">{fmt(client.lastPaidAt)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Session &amp; diagnostics</div>
          </div>
          <div className="card-body">
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Last signed in</span>
                <span className="kv-val">{timeAgo(session.lastSignedInAt)}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Last activity</span>
                <span className="kv-val">{timeAgo(session.lastActivityAt)}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Connections (30d)</span>
                <span className="kv-val">{session.connectionEvents30d}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Disconnects (30d)</span>
                <span className="kv-val">
                  {session.disconnectEvents30d > 0 ? (
                    <span style={{ color: session.disconnectEvents30d > 5 ? "var(--yellow)" : "inherit" }}>
                      {session.disconnectEvents30d}
                    </span>
                  ) : "0"}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Admin actions (30d)</span>
                <span className="kv-val">{session.adminEvents30d}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Exit regions</span>
                <span className="kv-val">
                  {session.exitRegions.length === 0 ? (
                    <span style={{ color: "var(--text-3)" }}>None</span>
                  ) : (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {session.exitRegions.slice(0, 6).map((r) => {
                        const dashIdx = r.indexOf("-");
                        const cc = dashIdx > -1 ? r.slice(0, dashIdx) : r;
                        const city = dashIdx > -1 ? r.slice(dashIdx + 1) : r;
                        return (
                          <span
                            key={r}
                            style={{
                              display: "inline-flex", alignItems: "center", gap: 4,
                              fontSize: 12, background: "var(--surface-2)",
                              border: "1px solid var(--border)", borderRadius: 6,
                              padding: "2px 7px",
                            }}
                          >
                            <FlagImg cc={cc} size={12} />
                            {city}
                          </span>
                        );
                      })}
                      {session.exitRegions.length > 6 && (
                        <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                          +{session.exitRegions.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Suspended devices</span>
                <span className="kv-val">
                  {traffic.suspendedDevices > 0 ? (
                    <span style={{ color: "var(--red)" }}>{traffic.suspendedDevices}</span>
                  ) : "0"}
                </span>
              </div>
              {data.passwordReset && (
                <div className="kv-row">
                  <span className="kv-key">Password reset</span>
                  <span className="kv-val" style={{ fontSize: 12 }}>
                    {data.passwordReset.consumedAt
                      ? <span style={{ color: "var(--green)" }}>Used {timeAgo(data.passwordReset.consumedAt)}</span>
                      : <span style={{ color: "var(--yellow)" }}>Pending \\u2014 expires {timeAgo(data.passwordReset.expiresAt)}</span>
                    }
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-hdr">
          <div className="card-title">VPN Devices</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="tbl-stat">
              <span className="tbl-stat-val green">{traffic.activeDevices}</span> active
            </span>
            <span className="tbl-stat">
              <span className="tbl-stat-val">{traffic.provisionedDevices}</span> total
            </span>
          </div>
        </div>
        <Table>
          <thead>
            <tr>
              <Th width={40}>#</Th>
              <Th>Name</Th>
              <Th>Platform</Th>
              <Th>Status</Th>
              <Th>IP Address</Th>
              <Th>Exit Node</Th>
              <Th>Pool</Th>
              <Th>Config issued</Th>
              <Th>Last seen</Th>
            </tr>
          </thead>
          <tbody>
            {devices.length === 0 && <TableEmpty colSpan={9} title="No devices enrolled" />}
            {devices.map((d, i) => (
              <Tr key={d.id}>
                <Td variant="num">{i + 1}</Td>
                <Td variant="primary">
                  <div>{d.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-4)", fontFamily: "var(--font-mono)" }}>
                    {d.publicKeyPreview}
                  </div>
                </Td>
                <Td>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5 }}>
                    <span style={{ color: "var(--text-3)", fontFamily: "var(--font-mono)", fontSize: 11 }}>
                      {PLATFORM_ICON[d.platform] ?? "\\u2014"}
                    </span>
                    <span style={{ textTransform: "capitalize", color: "var(--text-2)" }}>{d.platform}</span>
                  </span>
                </Td>
                <Td>
                  {d.status === "active" && <span className="badge badge-green">Active</span>}
                  {d.status === "revoked" && <span className="badge badge-red">Revoked</span>}
                  {d.status === "disabled" && <span className="badge badge-gray">Disabled</span>}
                </Td>
                <Td variant="mono">{d.ipv4Address}</Td>
                <Td>
                  {d.node ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <FlagImg cc={d.node.countryCode} size={14} />
                      {d.node.city}
                    </span>
                  ) : (
                    <span style={{ color: "var(--text-4)" }}>\\u2014</span>
                  )}
                </Td>
                <Td variant="muted">{d.pool?.name ?? "\\u2014"}</Td>
                <Td variant="muted">{fmt(d.lastConfigIssuedAt)}</Td>
                <Td variant="muted">
                  {d.lastSeenAt ? (
                    <span
                      style={{
                        color: (Date.now() - new Date(d.lastSeenAt).getTime()) < 3_600_000
                          ? "var(--green)"
                          : "inherit",
                      }}
                    >
                      {timeAgo(d.lastSeenAt)}
                    </span>
                  ) : "\\u2014"}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Transactions</div>
            <div style={{ display: "flex", gap: 8 }}>
              <span className="tbl-stat">
                <span className="tbl-stat-val green">{money(commercial.settledRevenueUsd)}</span> settled
              </span>
              <span className="tbl-stat">
                <span className="tbl-stat-val">{commercial.totalTransactions}</span> total
              </span>
            </div>
          </div>
          <Table>
            <thead>
              <tr>
                <Th>Invoice ID</Th>
                <Th>Status</Th>
                <Th>Plan</Th>
                <Th>Amount</Th>
                <Th>Date</Th>
                <Th width={50} />
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 && <TableEmpty colSpan={6} title="No transactions" />}
              {transactions.map((t) => (
                <Tr key={t.id}>
                  <Td variant="mono" style={{ fontSize: 11.5 }}>
                    {t.btcpayId.slice(0, 12)}\\u2026
                  </Td>
                  <Td>
                    {t.status === "settled" && <span className="badge badge-green">Settled</span>}
                    {t.status === "pending" && <span className="badge badge-yellow">Pending</span>}
                    {t.status === "expired" && <span className="badge badge-gray">Expired</span>}
                    {t.status === "invalid" && <span className="badge badge-red">Void</span>}
                  </Td>
                  <Td>
                    <span className="badge badge-accent" style={{ textTransform: "capitalize" }}>
                      {t.plan}
                    </span>
                  </Td>
                  <Td variant="primary">
                    <div>{money(t.amountUsd)}</div>
                    <div style={{ fontSize: 11, color: "var(--text-4)", fontFamily: "var(--font-mono)" }}>
                      {Number(t.amountSats).toLocaleString()} sats
                    </div>
                  </Td>
                  <Td variant="muted">{fmtTime(t.createdAt)}</Td>
                  <Td>
                    <Link
                      href={\`/dashboard/billing/\${t.id}\`}
                      className="btn btn-ghost btn-xs"
                      title="View invoice"
                      style={{ padding: "3px 6px" }}
                    >
                      <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9 2a2 2 0 00-2 2v8a2 2 0 002 2h6a2 2 0 002-2V6.414A2 2 0 0016.414 5L14 2.586A2 2 0 0012.586 2H9z" />
                        <path d="M3 8a2 2 0 012-2v10h8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
                      </svg>
                    </Link>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Activity log</div>
            <div style={{ display: "flex", gap: 8 }}>
              {errorEvents.length > 0 && (
                <span className="tbl-stat">
                  <span className="tbl-stat-val red">{errorEvents.length}</span> errors
                </span>
              )}
              {warnEvents.length > 0 && (
                <span className="tbl-stat">
                  <span className="tbl-stat-val yellow">{warnEvents.length}</span> warnings
                </span>
              )}
              <span className="tbl-stat">
                <span className="tbl-stat-val">{events.length}</span> total
              </span>
            </div>
          </div>
          <Table>
            <thead>
              <tr>
                <Th>Time</Th>
                <Th>Sev</Th>
                <Th>Type</Th>
                <Th>Message</Th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 && <TableEmpty colSpan={4} title="No activity recorded" />}
              {events.slice(0, 15).map((ev) => (
                <Tr key={ev.id}>
                  <Td variant="muted" style={{ whiteSpace: "nowrap" }}>{timeAgo(ev.createdAt)}</Td>
                  <Td>
                    <span
                      style={{
                        display: "inline-block",
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: SEVERITY_COLOR[ev.severity] ?? "var(--text-4)",
                        boxShadow: ev.severity === "error"
                          ? "0 0 6px rgba(248,113,113,0.6)"
                          : ev.severity === "warn"
                          ? "0 0 4px rgba(251,191,36,0.4)"
                          : "none",
                        flexShrink: 0,
                      }}
                      title={ev.severity}
                    />
                  </Td>
                  <Td>
                    <span
                      className="badge badge-gray"
                      style={{
                        textTransform: "capitalize",
                        fontSize: 11,
                        borderColor: ev.severity === "error" ? "var(--red-border)" : undefined,
                        color: ev.severity === "error" ? "var(--red)" : undefined,
                        background: ev.severity === "error" ? "var(--red-bg)" : undefined,
                      }}
                    >
                      {ev.type}
                    </span>
                  </Td>
                  <Td
                    style={{
                      maxWidth: 220,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      fontSize: 12.5,
                      color: ev.severity === "error"
                        ? "var(--red)"
                        : ev.severity === "warn"
                        ? "var(--yellow)"
                        : "var(--text-2)",
                    }}
                    title={ev.message}
                  >
                    {ev.message}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </div>
  );
}
`;

fs.writeFileSync(target, content, 'utf8');
console.log('Written', content.length, 'chars to', target);
