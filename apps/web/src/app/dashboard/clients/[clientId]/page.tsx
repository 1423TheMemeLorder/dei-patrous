import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetchJson } from "../../../_lib/auth";
import { MutationActionButton, TableActions } from "../../components/TableActions";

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
  };
  commercial: {
    settledRevenue: number;
    transactionCount: number;
  };
  devices: Array<{
    id: string;
    name: string;
    platform: string;
    status: string;
    ipv4Address: string;
    lastConfigIssuedAt: string | null;
    lastSeenAt: string | null;
    node: { city: string; countryCode: string } | null;
    pool: { name: string } | null;
  }>;
  events: Array<{
    id: string;
    type: string;
    severity: string;
    message: string;
    createdAt: string;
    sourceIp: string | null;
    nodeLabel: string | null;
  }>;
  passwordReset: { expiresAt: string; previewUrl?: string } | null;
  session: { lastSeenAt: string } | null;
  traffic: {
    tunnelEvents30d: number;
    preferredRegion: string | null;
    activeDevices: number;
  };
  transactions: Array<{
    id: string;
    btcpayId: string;
    status: string;
    plan: string;
    amountUsd: number;
    amountSats: string;
    createdAt: string;
  }>;
};

function flagEmoji(cc: string) {
  if (!cc || cc.length !== 2) return "🌐";
  return cc
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e0 + c.charCodeAt(0) - 65))
    .join("");
}

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fmtTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(usd);
}

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default async function ClientDetailPage({
  params,
}: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const data = await apiFetchJson<ClientOverview | null>(`/clients/${clientId}/overview`, null);
  if (!data) notFound();

  const { client, commercial, devices, events, session, traffic, transactions } = data;

  const planBadge =
    client.plan === "enterprise" ? (
      <span className="badge badge-purple">Enterprise</span>
    ) : client.plan === "pro" ? (
      <span className="badge badge-accent">Pro</span>
    ) : (
      <span className="badge badge-gray">Free</span>
    );

  const statusBadge =
    client.status === "active" ? (
      <span className="badge badge-green">Active</span>
    ) : (
      <span className="badge badge-red">Suspended</span>
    );

  return (
    <>
      {/* Top bar */}
      <div className="topbar">
        <nav className="topbar-crumb">
          <Link href="/dashboard" style={{ color: "var(--text-3)", textDecoration: "none" }}>
            Dashboard
          </Link>
          <span className="sep" style={{ color: "var(--text-4)", margin: "0 4px" }}>
            /
          </span>
          <Link
            href="/dashboard/clients"
            style={{ color: "var(--text-3)", textDecoration: "none" }}
          >
            Clients
          </Link>
          <span className="sep" style={{ color: "var(--text-4)", margin: "0 4px" }}>
            /
          </span>
          <span className="topbar-current">{client.name}</span>
        </nav>
        <div className="topbar-spacer" />
        {planBadge}
        {statusBadge}
      </div>

      <div className="app-content">
        {/* Client header */}
        <div className="page-hdr">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div className="avatar" style={{ width: 48, height: 48, fontSize: 18 }}>
              {initials(client.name)}
            </div>
            <div>
              <div className="page-title">{client.name}</div>
              <div className="page-sub">{client.email}</div>
            </div>
          </div>
          <div className="page-actions">
            <MutationActionButton
              action="send-reset-email"
              url={`/api/admin/clients/${client.id}`}
              label="Send password reset"
              variant="ghost"
            />
            {client.status === "active" ? (
              <MutationActionButton
                action="suspend"
                url={`/api/admin/clients/${client.id}`}
                label="Suspend account"
                variant="danger"
                confirm={`Suspend ${client.name}? They won't be able to sign in.`}
              />
            ) : (
              <MutationActionButton
                action="reactivate"
                url={`/api/admin/clients/${client.id}`}
                label="Reactivate account"
                variant="success"
              />
            )}
          </div>
        </div>

        {/* Stat cards */}
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          <div className="stat-card">
            <div className="stat-label">Settled revenue</div>
            <div className="stat-value">{money(commercial.settledRevenue)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Transactions</div>
            <div className="stat-value">{commercial.transactionCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Tunnel events (30d)</div>
            <div className="stat-value">{traffic.tunnelEvents30d}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active devices</div>
            <div className="stat-value">{traffic.activeDevices}</div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 20 }}>
          {/* Account details */}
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
                  <span className="kv-val" style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>
                    {client.email}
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
                    {client.region
                      ? `${flagEmoji(client.region)} ${client.region.toUpperCase()}`
                      : "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Joined</span>
                  <span className="kv-val">{fmt(client.joinedAt)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Access until</span>
                  <span className="kv-val">{fmt(client.accessEndsAt)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Last paid</span>
                  <span className="kv-val">{fmt(client.lastPaidAt)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Last sign-in</span>
                  <span className="kv-val">{session ? timeAgo(session.lastSeenAt) : "Never"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Traffic & sessions */}
          <div className="card">
            <div className="card-hdr">
              <div className="card-title">Traffic & usage</div>
            </div>
            <div className="card-body">
              <div className="kv-list">
                <div className="kv-row">
                  <span className="kv-key">Active devices</span>
                  <span className="kv-val">{traffic.activeDevices}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Preferred region</span>
                  <span className="kv-val">
                    {traffic.preferredRegion
                      ? `${flagEmoji(traffic.preferredRegion)} ${traffic.preferredRegion.toUpperCase()}`
                      : "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Tunnel events (30d)</span>
                  <span className="kv-val">{traffic.tunnelEvents30d}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Total devices issued</span>
                  <span className="kv-val">{devices.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Devices */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-hdr">
            <div className="card-title">VPN Devices</div>
            <span className="badge badge-gray">{devices.length}</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>IP Address</th>
                  <th>Exit Node</th>
                  <th>Pool</th>
                  <th>Config issued</th>
                  <th>Last seen</th>
                </tr>
              </thead>
              <tbody>
                {devices.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <div className="empty-state">
                        <div className="empty-title">No devices</div>
                      </div>
                    </td>
                  </tr>
                )}
                {devices.map((d, i) => (
                  <tr key={d.id}>
                    <td className="td-num">{i + 1}</td>
                    <td className="td-primary">{d.name}</td>
                    <td>
                      {d.status === "active" && <span className="badge badge-green">Active</span>}
                      {d.status === "revoked" && <span className="badge badge-red">Revoked</span>}
                      {d.status === "disabled" && (
                        <span className="badge badge-gray">Disabled</span>
                      )}
                    </td>
                    <td className="td-mono">{d.ipv4Address}</td>
                    <td>
                      {d.node ? (
                        `${flagEmoji(d.node.countryCode)} ${d.node.city}`
                      ) : (
                        <span className="td-muted">—</span>
                      )}
                    </td>
                    <td className="td-muted">{d.pool?.name ?? "—"}</td>
                    <td className="td-muted">{fmt(d.lastConfigIssuedAt)}</td>
                    <td className="td-muted">{d.lastSeenAt ? timeAgo(d.lastSeenAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid-2">
          {/* Transactions */}
          <div className="card">
            <div className="card-hdr">
              <div className="card-title">Transactions</div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Status</th>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <div className="empty-state">
                          <div className="empty-title">No transactions</div>
                        </div>
                      </td>
                    </tr>
                  )}
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="td-mono" style={{ fontSize: 11.5 }}>
                        {t.btcpayId.slice(0, 12)}…
                      </td>
                      <td>
                        {t.status === "settled" && (
                          <span className="badge badge-green">Settled</span>
                        )}
                        {t.status === "pending" && (
                          <span className="badge badge-yellow">Pending</span>
                        )}
                        {t.status === "expired" && (
                          <span className="badge badge-gray">Expired</span>
                        )}
                        {t.status === "invalid" && <span className="badge badge-red">Invalid</span>}
                      </td>
                      <td>
                        <span
                          className="badge badge-accent"
                          style={{ textTransform: "capitalize" }}
                        >
                          {t.plan}
                        </span>
                      </td>
                      <td className="td-primary">{money(t.amountUsd)}</td>
                      <td className="td-muted">{fmtTime(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent activity */}
          <div className="card">
            <div className="card-hdr">
              <div className="card-title">Recent activity</div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  {events.length === 0 && (
                    <tr>
                      <td colSpan={3}>
                        <div className="empty-state">
                          <div className="empty-title">No events</div>
                        </div>
                      </td>
                    </tr>
                  )}
                  {events.slice(0, 10).map((ev) => (
                    <tr key={ev.id}>
                      <td className="td-muted">{timeAgo(ev.createdAt)}</td>
                      <td>
                        <span className="badge badge-gray" style={{ textTransform: "capitalize" }}>
                          {ev.type}
                        </span>
                      </td>
                      <td
                        style={{
                          maxWidth: 200,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          color: "var(--text-2)",
                        }}
                      >
                        {ev.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
