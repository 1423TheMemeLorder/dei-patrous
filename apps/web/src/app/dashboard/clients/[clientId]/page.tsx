import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetchJson } from "../../../_lib/auth";
import { FlagImg } from "../../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../../components/Table";
import { MutationActionButton } from "../../components/TableActions";
import { ActivityLogCard } from "./ActivityLogCard";
import { ClientProfileCard } from "./ClientProfileCard";
import styles from "./page.module.css";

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

const PLATFORM_LABEL: Record<string, string> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
  android: "Android",
  ios: "iOS",
  router: "Router",
};

function regionCC(region: string): string {
  return REGION_CC[region.toLowerCase()] ?? "";
}

function fmt(iso: string | null) {
  if (!iso) return "\u2014";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fmtTime(iso: string | null) {
  if (!iso) return "\u2014";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timeAgo(iso: string | null) {
  if (!iso) return "\u2014";
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(usd) || 0);
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function daysUntil(iso: string | null) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

function invoiceStatusBadge(status: string) {
  if (status === "settled") return <span className="badge badge-green">Settled</span>;
  if (status === "pending") return <span className="badge badge-yellow">Pending</span>;
  if (status === "expired") return <span className="badge badge-gray">Expired</span>;
  return <span className="badge badge-red">Void</span>;
}

function planBadge(plan: string) {
  if (plan === "enterprise") return <span className="badge badge-purple">Enterprise</span>;
  if (plan === "pro") return <span className="badge badge-accent">Pro</span>;
  return <span className="badge badge-gray">Free</span>;
}

export default async function ClientDetailPage({
  params,
}: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const data = await apiFetchJson<ClientOverview | null>(`/clients/${clientId}/overview`, null);
  if (!data) notFound();

  const { client, commercial, devices, events, session, traffic, transactions, passwordReset } =
    data;

  const days = daysUntil(client.accessEndsAt);
  const errorEvents = events.filter((event) => event.severity === "error");
  const warningEvents = events.filter((event) => event.severity === "warn");
  const latestTransaction = transactions[0] ?? null;

  const alerts = [
    errorEvents.length > 0
      ? `${errorEvents.length} error event${errorEvents.length === 1 ? "" : "s"}`
      : null,
    client.status === "suspended" ? "Account suspended" : null,
    days !== null && days <= 0 ? "Access expired" : null,
    days !== null && days > 0 && days <= 7 ? `Access expires in ${days}d` : null,
    passwordReset && !passwordReset.consumedAt ? "Password reset pending" : null,
  ].filter((value): value is string => Boolean(value));

  const accessBadge =
    days !== null ? (
      days <= 0 ? (
        <span className="badge badge-red">Expired</span>
      ) : days <= 7 ? (
        <span className="badge badge-yellow">{days}d left</span>
      ) : (
        <span className="badge badge-green">{days}d left</span>
      )
    ) : (
      <span className="badge badge-accent">Unlimited</span>
    );

  return (
    <div className="app-content">
      <div className={styles.page}>
        <Link href="/dashboard/clients" className={`btn btn-ghost ${styles.back}`}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M9.707 4.293a1 1 0 010 1.414L5.414 10l4.293 4.293a1 1 0 01-1.414 1.414l-5-5a1 1 0 010-1.414l5-5a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
            <path
              fillRule="evenodd"
              d="M4 10a1 1 0 011-1h11a1 1 0 110 2H5a1 1 0 01-1-1z"
              clipRule="evenodd"
            />
          </svg>
          Back to clients
        </Link>

        <div className={styles.header}>
          <div className={styles.headerAvatar}>{initials(client.name)}</div>
          <div className={styles.headerInfo}>
            <h1 className={styles.headerName}>{client.name}</h1>
            <div className={styles.headerMeta}>
              <span className={styles.mono}>{client.email}</span>
              {client.region ? (
                <span className={styles.metaItem}>
                  <FlagImg cc={regionCC(client.region)} size={13} />
                  {client.region}
                </span>
              ) : null}
              <span className={styles.metaItem}>Joined {fmt(client.joinedAt)}</span>
            </div>
          </div>
          <div className={styles.headerBadges}>
            {client.status === "active" ? (
              <span className="badge badge-green">
                <span className="dot dot-green" />
                Active
              </span>
            ) : (
              <span className="badge badge-red">
                <span className="dot dot-red" />
                Suspended
              </span>
            )}
            {planBadge(client.plan)}
            {accessBadge}
          </div>
        </div>

        {alerts.length > 0 && (
          <div className={styles.alertBar}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.72-1.36 3.486 0l6.518 11.591c.75 1.334-.213 2.99-1.742 2.99H3.48c-1.53 0-2.492-1.656-1.742-2.99L8.257 3.1zM11 13a1 1 0 10-2 0 1 1 0 002 0zm-1-6a1 1 0 00-1 1v3a1 1 0 102 0V8a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span className={styles.alertTitle}>Needs attention</span>
            <div className={styles.alertItems}>
              {alerts.map((alert) => (
                <span key={alert} className={styles.alertChip}>
                  {alert}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Revenue</div>
            <div className="stat-value">{money(commercial.settledRevenueUsd)}</div>
            <div className="stat-sub">
              {commercial.pendingRevenueUsd > 0
                ? `${money(commercial.pendingRevenueUsd)} pending`
                : `${commercial.totalTransactions} transaction${commercial.totalTransactions === 1 ? "" : "s"}`}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Sessions (30d)</div>
            <div className="stat-value">{session.connectionEvents30d}</div>
            <div className="stat-sub">
              {session.disconnectEvents30d} disconnect{session.disconnectEvents30d === 1 ? "" : "s"}
              {" "}
              &middot; last {timeAgo(session.lastActivityAt)}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Devices</div>
            <div className="stat-value">{traffic.provisionedDevices}</div>
            <div className="stat-sub">
              {traffic.activeDevices} active &middot; {traffic.suspendedDevices} suspended
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Access</div>
            <div className="stat-value">{days === null ? "\u221e" : `${Math.max(0, days)}d`}</div>
            <div className="stat-sub">
              {days === null ? "No expiry set" : fmt(client.accessEndsAt)}
            </div>
          </div>
        </div>

        <div className={styles.grid}>
          <div className={styles.main}>
            <ClientProfileCard
              clientId={client.id}
              initialEmail={client.email}
              initialName={client.name}
              initialRegion={client.region}
              plan={client.plan}
              status={client.status}
              joinedAt={client.joinedAt}
              accessEndsAt={client.accessEndsAt}
              lastPaidAt={client.lastPaidAt}
              registeredAccountEmail={session.registeredAccountEmail}
            />

            <div className="card">
              <div className="card-hdr">
                <div>
                  <div className="card-title">VPN devices</div>
                  <div className="card-sub">
                    Device identity, assigned exit node, and connection state
                  </div>
                </div>
                <div className={styles.statChips}>
                  <span className="tbl-stat">
                    <span className="tbl-stat-val green">{traffic.activeDevices}</span> active
                  </span>
                  {traffic.suspendedDevices > 0 && (
                    <span className="tbl-stat">
                      <span className="tbl-stat-val red">{traffic.suspendedDevices}</span> suspended
                    </span>
                  )}
                  <span className="tbl-stat">
                    <span className="tbl-stat-val">{traffic.provisionedDevices}</span> total
                  </span>
                </div>
              </div>
              <Table>
                <thead>
                  <tr>
                    <Th>Device</Th>
                    <Th>Platform</Th>
                    <Th>Status</Th>
                    <Th>IP address</Th>
                    <Th>Exit node</Th>
                    <Th>Last seen</Th>
                  </tr>
                </thead>
                <tbody>
                  {devices.length === 0 && (
                    <TableEmpty
                      colSpan={6}
                      title="No devices enrolled"
                      sub="Devices appear here once the client provisions a WireGuard config from the portal."
                    />
                  )}
                  {devices.map((device) => (
                    <Tr key={device.id}>
                      <Td variant="primary">
                        <div>{device.name}</div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--text-4)",
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          {device.publicKeyPreview}
                        </div>
                      </Td>
                      <Td variant="muted">{PLATFORM_LABEL[device.platform] ?? device.platform}</Td>
                      <Td>
                        {device.status === "active" && <span className="badge badge-green">Active</span>}
                        {device.status === "revoked" && <span className="badge badge-red">Revoked</span>}
                        {device.status === "disabled" && <span className="badge badge-gray">Disabled</span>}
                      </Td>
                      <Td variant="mono">{device.ipv4Address}</Td>
                      <Td>
                        {device.node ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <FlagImg cc={device.node.countryCode} size={13} />
                            {device.node.city}
                          </span>
                        ) : (
                          <span style={{ color: "var(--text-4)" }}>\u2014</span>
                        )}
                      </Td>
                      <Td variant="muted">
                        {device.lastSeenAt ? (
                          <span
                            style={{
                              color:
                                Date.now() - new Date(device.lastSeenAt).getTime() < 3_600_000
                                  ? "var(--green)"
                                  : undefined,
                            }}
                          >
                            {timeAgo(device.lastSeenAt)}
                          </span>
                        ) : (
                          "\u2014"
                        )}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>

            <div className="card">
              <div className="card-hdr">
                <div>
                  <div className="card-title">Recent transactions</div>
                  <div className="card-sub">
                    {transactions.length === 0
                      ? "No invoices yet"
                      : `Showing ${Math.min(transactions.length, 5)} of ${transactions.length} invoice${transactions.length === 1 ? "" : "s"}`}
                  </div>
                </div>
                {transactions.length > 0 && (
                  <Link
                    href={`/dashboard/clients/${client.id}/transactions`}
                    className="btn btn-ghost btn-xs"
                  >
                    Full history →
                  </Link>
                )}
              </div>
              <Table>
                <thead>
                  <tr>
                    <Th>Invoice ID</Th>
                    <Th>Status</Th>
                    <Th>Plan</Th>
                    <Th>Amount</Th>
                    <Th>Date</Th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 && (
                    <TableEmpty
                      colSpan={5}
                      title="No invoices yet"
                      sub="Billing activity will appear here once invoices are generated."
                    />
                  )}
                  {transactions.slice(0, 5).map((transaction) => (
                    <Tr key={transaction.id}>
                      <Td variant="mono" style={{ fontSize: 11.5 }}>
                        {transaction.btcpayId.slice(0, 14)}&hellip;
                      </Td>
                      <Td>{invoiceStatusBadge(transaction.status)}</Td>
                      <Td>{planBadge(transaction.plan)}</Td>
                      <Td variant="primary">
                        <div>{money(transaction.amountUsd)}</div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--text-4)",
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          {Number(transaction.amountSats).toLocaleString()} sats
                        </div>
                      </Td>
                      <Td variant="muted">{fmtTime(transaction.createdAt)}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>

            <ActivityLogCard
              events={events}
              errorCount={errorEvents.length}
              warnCount={warningEvents.length}
            />
          </div>

          <aside className={styles.sidebar}>
            <div className="card">
              <div className="card-hdr">
                <div className="card-title">Admin actions</div>
              </div>
              <div className="card-body">
                <div className={styles.actionStack}>
                  <Link
                    href={`/dashboard/clients/${client.id}/transactions`}
                    className="btn btn-secondary btn-full"
                  >
                    View all transactions
                  </Link>
                  <Link
                    href={`/dashboard/clients/${client.id}/activity`}
                    className="btn btn-secondary btn-full"
                  >
                    Open full activity log
                  </Link>
                  <div className={styles.actionDivider} />
                  <MutationActionButton
                    action="send-reset-email"
                    url={`/api/admin/clients/${client.id}`}
                    label="Send password reset"
                    variant="ghost"
                    confirm={`Send a password reset email to ${client.name}?`}
                  />
                  {client.status === "active" ? (
                    <MutationActionButton
                      action="suspend"
                      url={`/api/admin/clients/${client.id}`}
                      label="Suspend client"
                      variant="danger"
                      confirm={`Suspend ${client.name}? They won't be able to sign in.`}
                    />
                  ) : (
                    <MutationActionButton
                      action="reactivate"
                      url={`/api/admin/clients/${client.id}`}
                      label="Reactivate client"
                      variant="success"
                      confirm={`Reactivate ${client.name}? They will regain access.`}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-hdr">
                <div className="card-title">Session</div>
              </div>
              <div className="kv-list" style={{ padding: "0 20px" }}>
                <div className="kv-row">
                  <span className="kv-key">Last signed in</span>
                  <span className="kv-val">{timeAgo(session.lastSignedInAt)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Last activity</span>
                  <span className="kv-val">{timeAgo(session.lastActivityAt)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Account email</span>
                  <span className="kv-val" style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>
                    {session.registeredAccountEmail ?? (
                      <span style={{ color: "var(--text-4)" }}>\u2014</span>
                    )}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Admin actions</span>
                  <span className="kv-val">{session.adminEvents30d} in 30d</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Exit regions</span>
                  <span className="kv-val">
                    {session.exitRegions.length > 0
                      ? `${session.exitRegions.length} region${session.exitRegions.length === 1 ? "" : "s"}`
                      : "\u2014"}
                  </span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-hdr">
                <div className="card-title">Access &amp; support</div>
              </div>
              <div className="kv-list" style={{ padding: "0 20px" }}>
                <div className="kv-row">
                  <span className="kv-key">Window</span>
                  <span className="kv-val">{accessBadge}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Expires</span>
                  <span className="kv-val">{fmt(client.accessEndsAt)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Last paid</span>
                  <span className="kv-val">{fmt(client.lastPaidAt)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Password reset</span>
                  <span className="kv-val">
                    {passwordReset ? (
                      passwordReset.consumedAt ? (
                        <span style={{ color: "var(--text-3)" }}>
                          Used {timeAgo(passwordReset.consumedAt)}
                        </span>
                      ) : (
                        <span style={{ color: "var(--yellow)" }}>
                          Pending - expires {timeAgo(passwordReset.expiresAt)}
                        </span>
                      )
                    ) : (
                      <span style={{ color: "var(--text-4)" }}>None</span>
                    )}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Latest invoice</span>
                  <span className="kv-val">
                    {latestTransaction ? (
                      <>
                        {money(latestTransaction.amountUsd)}{" "}
                        <span style={{ color: "var(--text-3)" }}>
                          &middot; {latestTransaction.status}
                        </span>
                      </>
                    ) : (
                      <span style={{ color: "var(--text-4)" }}>None</span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {session.exitRegions.length > 0 && (
              <div className="card">
                <div className="card-hdr">
                  <div className="card-title">Exit coverage</div>
                  <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                    {session.exitRegions.length} region{session.exitRegions.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="card-body">
                  <div className={styles.chipRow}>
                    {session.exitRegions.map((region) => {
                      const dashIndex = region.indexOf("-");
                      const cc = dashIndex > -1 ? region.slice(0, dashIndex) : region;
                      const city = dashIndex > -1 ? region.slice(dashIndex + 1) : region;
                      return (
                        <span key={region} className={styles.chip}>
                          <FlagImg cc={cc} size={12} />
                          {city}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
