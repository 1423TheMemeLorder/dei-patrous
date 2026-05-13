import { notFound } from "next/navigation";

import { apiFetchJson } from "../../../_lib/auth";
import { ActionExternalLink, ActionLink, MutationActionButton, TableActions } from "../../components/TableActions";

export const dynamic = "force-dynamic";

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
  devices: {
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
  }[];
  events: {
    clientEmail: string | null;
    createdAt: string;
    id: string;
    message: string;
    nodeLabel: string | null;
    severity: string;
    sourceIp: string | null;
    type: string;
  }[];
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
  transactions: {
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
  }[];
};

function formatDate(value: string | null) {
  if (!value) {
    return "—";
  }

  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function money(amount: number) {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function badgeTone(value: string) {
  if (["active", "settled", "info"].includes(value)) return "green";
  if (["pending", "warn"].includes(value)) return "amber";
  if (["suspended", "expired", "invalid", "error", "revoked", "disabled"].includes(value)) return "red";
  if (["enterprise", "connection"].includes(value)) return "violet";
  if (["pro", "auth"].includes(value)) return "blue";
  return "gray";
}

async function getOverview(clientId: string) {
  return apiFetchJson<ClientOverview | null>(`/clients/${clientId}/overview`, null);
}

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const overview = await getOverview(clientId);

  if (!overview) {
    notFound();
  }

  const { client, commercial, devices, events, passwordReset, session, traffic, transactions } = overview;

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
          <ActionLink href="/dashboard/clients" label="Clients" />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">{client.name}</span>
        </div>
        <div className="dash-topbar-actions">
          <span className={`dash-pill ${client.status === "active" ? "green" : "red"}`}>
            <span className="dash-pill-dot" />
            {client.status}
          </span>
          <span className="dash-pill">{client.plan}</span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-stats">
          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico green">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <rect x="1" y="4" width="22" height="16" rx="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{money(commercial.settledRevenueUsd)}</div>
            <div className="dash-stat-lbl">Settled revenue</div>
            <div className="dash-stat-sub">{transactions.filter((invoice) => invoice.status === "settled").length} settled transactions</div>
          </div>

          <div className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico amber">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{transactions.length}</div>
            <div className="dash-stat-lbl">Transactions</div>
            <div className="dash-stat-sub">{money(commercial.pendingRevenueUsd)} still pending</div>
          </div>

          <div id="traffic" className="dash-stat">
            <div className="dash-stat-top">
              <div className="dash-stat-ico blue">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </div>
            </div>
            <div className="dash-stat-val">{session.connectionEvents30d}</div>
            <div className="dash-stat-lbl">30d tunnel events</div>
            <div className="dash-stat-sub">{session.disconnectEvents30d} disconnects and {session.adminEvents30d} admin events</div>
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
            <div className="dash-stat-val">{traffic.activeDevices}/{traffic.provisionedDevices}</div>
            <div className="dash-stat-lbl">Active devices</div>
            <div className="dash-stat-sub">{traffic.suspendedDevices} disabled or access-blocked</div>
          </div>
        </div>

        <div className="client-overview-grid">
          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <div className="dash-card-title">Account actions</div>
                <div className="dash-card-desc">Reset credentials, review commercial history, or jump into tunnel activity.</div>
              </div>
            </div>
            <div className="dash-card-body client-overview-body">
              <div className="client-kv-grid">
                <div className="client-kv"><span>Name</span><strong>{client.name}</strong></div>
                <div className="client-kv"><span>Email</span><strong>{client.email}</strong></div>
                <div className="client-kv"><span>Joined</span><strong>{formatDate(client.joinedAt)}</strong></div>
                <div className="client-kv"><span>Access until</span><strong>{formatDate(client.accessEndsAt)}</strong></div>
                <div className="client-kv"><span>Last paid</span><strong>{formatDate(client.lastPaidAt)}</strong></div>
                <div className="client-kv"><span>Last sign-in</span><strong>{formatDate(session.lastSignedInAt)}</strong></div>
              </div>

              <TableActions>
                <MutationActionButton
                  body={{ action: "send-reset-email" }}
                  busyLabel="Sending…"
                  endpoint={`/api/admin/clients/${client.id}`}
                  label="Send reset email"
                  showResponseMessage
                />
                <MutationActionButton
                  body={{ action: client.status === "active" ? "suspend" : "reactivate" }}
                  busyLabel="Saving…"
                  endpoint={`/api/admin/clients/${client.id}`}
                  label={client.status === "active" ? "Suspend client" : "Reactivate client"}
                />
                <ActionLink href={`/dashboard/billing?search=${encodeURIComponent(client.email)}`} label="View transactions" />
                <ActionLink href={`/dashboard/activity?search=${encodeURIComponent(client.email)}`} label="View activity" />
                <ActionExternalLink href={`mailto:${client.email}`} label="Email client" />
              </TableActions>

              <div className="client-reset-note">
                <strong>Latest reset email</strong>
                <span>{passwordReset ? `${formatDate(passwordReset.createdAt)} by ${passwordReset.requestedByEmail ?? "operator"}` : "No reset email sent yet"}</span>
                <span>{passwordReset ? `Expires ${formatDate(passwordReset.expiresAt)}` : "Use the button above to issue a password reset link."}</span>
              </div>
            </div>
          </div>

          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <div className="dash-card-title">Traffic and sessions</div>
                <div className="dash-card-desc">Operational footprint for this customer account.</div>
              </div>
            </div>
            <div className="dash-card-body client-overview-body">
              <div className="client-kv-grid">
                <div className="client-kv"><span>Provisioned devices</span><strong>{traffic.provisionedDevices}</strong></div>
                <div className="client-kv"><span>Active devices</span><strong>{traffic.activeDevices}</strong></div>
                <div className="client-kv"><span>Exit regions</span><strong>{session.exitRegions.length > 0 ? session.exitRegions.join(", ") : "Unassigned"}</strong></div>
                <div className="client-kv"><span>Last activity</span><strong>{formatDate(session.lastActivityAt)}</strong></div>
                <div className="client-kv"><span>Connection events 30d</span><strong>{session.connectionEvents30d}</strong></div>
                <div className="client-kv"><span>Disconnect events 30d</span><strong>{session.disconnectEvents30d}</strong></div>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">
            <div>
              <div className="dash-card-title">Devices</div>
              <div className="dash-card-desc">Provisioned endpoints, assigned IPs, and exit node placement.</div>
            </div>
          </div>
          <div className="dash-table-wrap">
            {devices.length === 0 ? (
              <div className="d-empty"><strong>No devices issued</strong><p>This account has not provisioned any WireGuard configs yet.</p></div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>Status</th>
                    <th>Address</th>
                    <th>Node</th>
                    <th className="col-lg">Pool</th>
                    <th className="col-lg">Last config</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map((device) => (
                    <tr key={device.id}>
                      <td>
                        <div className="d-city">{device.name}</div>
                        <div className="d-country">{device.platform} · {device.publicKeyPreview}</div>
                      </td>
                      <td><span className={`d-badge ${badgeTone(device.status)}`}>{device.status}</span></td>
                      <td><span className="d-ip">{device.ipv4Address}</span></td>
                      <td>{device.node ? `${device.node.countryCode}-${device.node.city}` : "Unassigned"}</td>
                      <td className="col-lg">{device.pool ? `${device.pool.name} · ${device.pool.cidr}` : "—"}</td>
                      <td className="col-lg">{formatDate(device.lastConfigIssuedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="client-overview-grid">
          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <div className="dash-card-title">Transactions</div>
                <div className="dash-card-desc">Recent invoices and settlement state.</div>
              </div>
            </div>
            <div className="dash-table-wrap">
              {transactions.length === 0 ? (
                <div className="d-empty"><strong>No transactions</strong><p>No invoices are linked to this client email yet.</p></div>
              ) : (
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Status</th>
                      <th>Plan</th>
                      <th>Amount</th>
                      <th className="col-lg">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td><span className="d-ip">{transaction.btcpayId}</span></td>
                        <td><span className={`d-badge ${badgeTone(transaction.status)}`}>{transaction.status}</span></td>
                        <td>{transaction.plan}</td>
                        <td>{money(transaction.amountUsd)}</td>
                        <td className="col-lg">{formatDate(transaction.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="dash-card">
            <div className="dash-card-head">
              <div>
                <div className="dash-card-title">Recent activity</div>
                <div className="dash-card-desc">Tunnel, admin, and auth events tied to this client.</div>
              </div>
            </div>
            <div className="dash-table-wrap">
              {events.length === 0 ? (
                <div className="d-empty"><strong>No recent activity</strong><p>No client-specific events have been recorded yet.</p></div>
              ) : (
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Type</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((event) => (
                      <tr key={event.id}>
                        <td><span className="d-ago">{formatDate(event.createdAt)}</span></td>
                        <td><span className={`d-badge ${badgeTone(event.type)}`}>{event.type}</span></td>
                        <td>
                          <div className="d-msg">{event.message.replace(/^\[seed\]\s*/, "")}</div>
                          <div className="d-country">{event.sourceIp ?? event.nodeLabel ?? "Control plane"}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}