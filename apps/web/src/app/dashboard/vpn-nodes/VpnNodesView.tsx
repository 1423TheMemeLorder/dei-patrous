"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "../components/Pagination";
import { CopyActionButton, MutationActionButton, TableActions } from "../components/TableActions";

type Node = {
  id: string;
  city: string;
  countryCode: string;
  countryName: string;
  publicIp: string;
  listenPort: number;
  engine: string;
  agentVersion: string;
  adminState: string;
  availableSlots: number;
  connectedClients: number;
  cpuLoadPct: number | null;
  memoryUsedPct: number | null;
  latencyMs: number | null;
  packetLossPct: number | null;
  rxMbps: number | null;
  txMbps: number | null;
  wireguardPublicKey: string | null;
  enrolledAt: string;
  lastSeenAt: string;
};

const PAGE_SIZE = 10;

function flagEmoji(cc: string) {
  if (!cc || cc.length !== 2) return "🌐";
  return cc
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e0 + c.charCodeAt(0) - 65))
    .join("");
}

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function staleness(lastSeenAt: string): "online" | "stale" | "offline" {
  const secs = (Date.now() - new Date(lastSeenAt).getTime()) / 1000;
  if (secs < 90) return "online";
  if (secs < 600) return "stale";
  return "offline";
}

function CapBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  const cls = pct > 85 ? "bad" : pct > 60 ? "warn" : "good";
  return (
    <div className="cap-bar">
      <div className="cap-track">
        <div className="cap-fill neutral" style={{ width: `${pct}%` }} />
      </div>
      <span style={{ fontSize: 11.5, color: "var(--text-3)", minWidth: 32, textAlign: "right" }}>
        {value}/{max + value}
      </span>
    </div>
  );
}

function AddNodeModal({ onClose }: { onClose: () => void }) {
  const [label, setLabel] = useState("");
  const [city, setCity] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [countryName, setCountryName] = useState("");
  const [hours, setHours] = useState("24");
  const [result, setResult] = useState<{ installCmd?: string; token?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const params = new URLSearchParams({
        label,
        city,
        countryCode,
        countryName,
        expiresInHours: hours,
      });
      const res = await fetch(`/api/node-installer?${params}`);
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setError(d.error ?? "Failed to generate installer.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `install-node-${city.toLowerCase().replace(/\s+/g, "-")}.sh`;
      a.click();
      URL.revokeObjectURL(url);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="modal">
        <div className="modal-hdr">
          <div className="modal-title">Enroll new VPN node</div>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
        <div className="modal-body">
          {result ? (
            <div>
              <div className="alert alert-success" style={{ marginBottom: 12 }}>
                Installer script downloaded.
              </div>
              <p style={{ fontSize: 13, color: "var(--text-2)" }}>
                Run the script on your server to enroll the node.
              </p>
            </div>
          ) : (
            <form id="add-node-form" onSubmit={handleSubmit}>
              {error && <div className="alert alert-error">{error}</div>}
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="node-label">
                    Label *
                  </label>
                  <input
                    id="node-label"
                    className="input w-full"
                    placeholder="nyc-01"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="node-city">
                    City *
                  </label>
                  <input
                    id="node-city"
                    className="input w-full"
                    placeholder="New York"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="node-country-code">
                    Country code *
                  </label>
                  <input
                    id="node-country-code"
                    className="input w-full"
                    placeholder="US"
                    maxLength={2}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                    required
                  />
                </div>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="node-country-name">
                    Country name *
                  </label>
                  <input
                    id="node-country-name"
                    className="input w-full"
                    placeholder="United States"
                    value={countryName}
                    onChange={(e) => setCountryName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-field" style={{ marginTop: 12 }}>
                <label className="form-label" htmlFor="node-token-hours">
                  Token expires in (hours)
                </label>
                <select
                  id="node-token-hours"
                  className="select w-full"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                >
                  <option value="1">1 hour</option>
                  <option value="6">6 hours</option>
                  <option value="24">24 hours</option>
                  <option value="72">72 hours</option>
                  <option value="168">1 week</option>
                </select>
              </div>
            </form>
          )}
        </div>
        {!result && (
          <div className="modal-ftr">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn-primary" form="add-node-form" type="submit" disabled={busy}>
              {busy ? "Generating…" : "Download installer"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VpnNodesView({ nodes }: { nodes: Node[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);

  const filtered = nodes.filter((n) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      n.city.toLowerCase().includes(q) ||
      n.publicIp.includes(q) ||
      n.countryName.toLowerCase().includes(q);
    const s = staleness(n.lastSeenAt);
    const matchStatus =
      statusFilter === "all" ||
      (statusFilter === "online" && s === "online") ||
      (statusFilter === "stale" && s === "stale") ||
      (statusFilter === "offline" && s === "offline") ||
      statusFilter === n.adminState;
    return matchSearch && matchStatus;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const onlineCount = nodes.filter((n) => staleness(n.lastSeenAt) === "online").length;
  const staleCount = nodes.filter((n) => staleness(n.lastSeenAt) === "stale").length;
  const totalSlots = nodes.reduce((s, n) => s + n.availableSlots + n.connectedClients, 0);

  return (
    <>
      {showModal && <AddNodeModal onClose={() => setShowModal(false)} />}

      <div className="topbar">
        <nav className="topbar-crumb">
          <Link href="/dashboard" style={{ color: "var(--text-3)", textDecoration: "none" }}>
            Dashboard
          </Link>
          <span style={{ color: "var(--text-4)", margin: "0 4px" }}>/</span>
          <span className="topbar-current">VPN Nodes</span>
        </nav>
        <div className="topbar-spacer" />
        <span className="badge badge-green">{onlineCount} online</span>
        {staleCount > 0 && <span className="badge badge-yellow">{staleCount} stale</span>}
        <span className="badge badge-gray">{totalSlots} total slots</span>
      </div>

      <div className="app-content">
        <div className="page-hdr">
          <div>
            <div className="page-title">VPN Nodes</div>
            <div className="page-sub">WireGuard exit nodes, health, and capacity</div>
          </div>
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                  clipRule="evenodd"
                />
              </svg>
              Enroll node
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="filters-bar" style={{ margin: 0, flex: 1 }}>
              <input
                className="input input-search"
                placeholder="Search city, IP, country…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <select
                className="select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All states</option>
                <option value="online">Online</option>
                <option value="stale">Stale</option>
                <option value="offline">Offline</option>
                <option value="active">Admin: active</option>
                <option value="maintenance">Admin: maintenance</option>
                <option value="draining">Admin: draining</option>
                <option value="disabled">Admin: disabled</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="th-num">#</th>
                  <th>Location</th>
                  <th>Public IP</th>
                  <th>Status</th>
                  <th>Admin State</th>
                  <th>Clients</th>
                  <th>Health</th>
                  <th>Last seen</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={9}>
                      <div className="empty-state">
                        <div className="empty-title">No nodes found</div>
                        <div className="empty-sub">Enroll a node to get started</div>
                      </div>
                    </td>
                  </tr>
                )}
                {paged.map((n, i) => {
                  const s = staleness(n.lastSeenAt);
                  const total = n.availableSlots + n.connectedClients;
                  return (
                    <tr key={n.id}>
                      <td className="td-num">{(page - 1) * PAGE_SIZE + i + 1}</td>
                      <td>
                        <div className="td-primary">
                          {flagEmoji(n.countryCode)} {n.city}
                        </div>
                        <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>
                          {n.countryName}
                        </div>
                      </td>
                      <td className="td-mono">
                        {n.publicIp}
                        <span style={{ color: "var(--text-4)" }}>:{n.listenPort}</span>
                      </td>
                      <td>
                        {s === "online" && <span className="badge badge-green">Online</span>}
                        {s === "stale" && <span className="badge badge-yellow">Stale</span>}
                        {s === "offline" && <span className="badge badge-red">Offline</span>}
                      </td>
                      <td>
                        {n.adminState === "active" && (
                          <span className="badge badge-gray">Active</span>
                        )}
                        {n.adminState === "maintenance" && (
                          <span className="badge badge-blue">Maintenance</span>
                        )}
                        {n.adminState === "draining" && (
                          <span className="badge badge-yellow">Draining</span>
                        )}
                        {n.adminState === "disabled" && (
                          <span className="badge badge-red">Disabled</span>
                        )}
                      </td>
                      <td>
                        <CapBar value={n.connectedClients} max={n.availableSlots} />
                      </td>
                      <td>
                        <div className="health-row" style={{ gap: 10 }}>
                          {n.cpuLoadPct !== null && (
                            <div className="h-metric">
                              <div
                                className="h-metric-v"
                                style={{
                                  color:
                                    n.cpuLoadPct > 80
                                      ? "var(--red)"
                                      : n.cpuLoadPct > 60
                                        ? "var(--yellow)"
                                        : "var(--text-1)",
                                }}
                              >
                                {n.cpuLoadPct}%
                              </div>
                              <div className="h-metric-k">CPU</div>
                            </div>
                          )}
                          {n.memoryUsedPct !== null && (
                            <div className="h-metric">
                              <div className="h-metric-v">{n.memoryUsedPct}%</div>
                              <div className="h-metric-k">RAM</div>
                            </div>
                          )}
                          {n.latencyMs !== null && (
                            <div className="h-metric">
                              <div className="h-metric-v">{n.latencyMs}ms</div>
                              <div className="h-metric-k">RTT</div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="td-muted">{timeAgo(n.lastSeenAt)} ago</td>
                      <td className="td-actions">
                        <TableActions>
                          <CopyActionButton value={n.publicIp} label="Copy IP" />
                          <Link
                            href={`/dashboard/activity?node=${n.id}`}
                            className="btn btn-ghost btn-xs"
                          >
                            Logs
                          </Link>
                          {n.adminState === "active" && (
                            <MutationActionButton
                              action="maintenance"
                              url={`/api/admin/nodes/${n.id}`}
                              label="Maintain"
                              variant="ghost"
                            />
                          )}
                          {n.adminState === "maintenance" && (
                            <MutationActionButton
                              action="activate"
                              url={`/api/admin/nodes/${n.id}`}
                              label="Activate"
                              variant="success"
                            />
                          )}
                          {n.adminState !== "disabled" && n.adminState !== "draining" && (
                            <MutationActionButton
                              action="drain"
                              url={`/api/admin/nodes/${n.id}`}
                              label="Drain"
                              variant="danger"
                              confirm={`Drain ${n.city}?`}
                            />
                          )}
                        </TableActions>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />
        </div>
      </div>
    </>
  );
}
