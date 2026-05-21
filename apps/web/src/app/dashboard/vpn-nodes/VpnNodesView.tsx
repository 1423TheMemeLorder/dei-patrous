"use client";

import { useState } from "react";
import { FlagImg } from "../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../components/Table";
import { Pagination } from "../components/Pagination";
import {
  ActionLink,
  CopyActionButton,
  MutationActionButton,
  TableActions,
} from "../components/TableActions";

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

export function AddNodeModal({ onClose }: { onClose: () => void }) {
  const [target, setTarget] = useState<"remote" | "dashboard">("remote");
  const [label, setLabel] = useState("");
  const [hours, setHours] = useState("24");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const cleanLabel = label.trim();
      const params = new URLSearchParams({
        label: cleanLabel || (target === "dashboard" ? "dashboard-node" : "vpn-node"),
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
      a.download = `install-node-${(cleanLabel || target).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.sh`;
      a.click();
      URL.revokeObjectURL(url);
      setDone(true);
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
          <div className="modal-title">Create node installer</div>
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
          {done ? (
            <div>
              <div className="alert alert-success" style={{ marginBottom: 12 }}>
                Installer downloaded.
              </div>
              <div className="kv-list" style={{ marginTop: 8 }}>
                <div className="kv-row">
                  <span className="kv-key">Upload</span>
                  <span className="kv-val">Copy the script to the VPN server</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Run</span>
                  <span className="kv-val" style={{ fontFamily: "var(--font-mono)" }}>
                    sudo bash install-node-*.sh
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Verify</span>
                  <span className="kv-val">Wait for the first heartbeat in this table</span>
                </div>
              </div>
            </div>
          ) : (
            <form id="add-node-form" onSubmit={handleSubmit}>
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                Set a label, download the installer, and run it on the Linux VPN server. The agent
                collects the server hostname, public IP, WireGuard port, capacity, and health.
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <div className="form-field" style={{ marginBottom: 12 }}>
                <label className="form-label" htmlFor="node-target">
                  Install target
                </label>
                <select
                  id="node-target"
                  className="select w-full"
                  value={target}
                  onChange={(e) => {
                    const next = e.target.value as "remote" | "dashboard";
                    setTarget(next);
                    if (next === "dashboard" && !label.trim()) setLabel("dashboard-node");
                  }}
                >
                  <option value="remote">Another VPN server</option>
                  <option value="dashboard">This dashboard server</option>
                </select>
                <div className="form-hint">
                  Choose this dashboard server when the control plane machine should also run the
                  node agent.
                </div>
              </div>
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="node-label">
                  Node label
                </label>
                <input
                  id="node-label"
                  className="input w-full"
                  placeholder={target === "dashboard" ? "dashboard-node" : "us-nyc-01"}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                />
              </div>
              <div className="form-field" style={{ marginTop: 12 }}>
                <label className="form-label" htmlFor="node-token-hours">
                  Enrollment token expiry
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
                <div className="form-hint">
                  The node will report its public IP, hostname, WireGuard port, capacity, and health
                  after the installer runs.
                </div>
              </div>
            </form>
          )}
        </div>
        {!done && (
          <div className="modal-ftr">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn-primary" form="add-node-form" type="submit" disabled={busy}>
              {busy ? "Generating..." : "Download installer"}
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
  const [pageSize, setPageSize] = useState(10);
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

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const onlineCount = nodes.filter((n) => staleness(n.lastSeenAt) === "online").length;
  const staleCount = nodes.filter((n) => staleness(n.lastSeenAt) === "stale").length;
  const totalSlots = nodes.reduce((s, n) => s + n.availableSlots + n.connectedClients, 0);

  return (
    <>
      {showModal && <AddNodeModal onClose={() => setShowModal(false)} />}

      <div className="card">
        <div className="table-toolbar">
          <div className="table-toolbar-main">
            <div className="table-controls">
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
              <div className="tbl-stats">
                <span className="tbl-stat">
                  <span className="tbl-stat-val green">{onlineCount}</span> online
                </span>
                <span className="tbl-stat">
                  <span className="tbl-stat-val yellow">{staleCount}</span> stale
                </span>
                <span className="tbl-stat">
                  <span className="tbl-stat-val">{nodes.length}</span> nodes
                </span>
              </div>
            </div>
          </div>
          <div className="table-toolbar-footer">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowModal(true)}
            >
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
            <Pagination
              page={page}
              pageSize={pageSize}
              total={filtered.length}
              onPage={setPage}
              onPageSize={(n) => {
                setPageSize(n);
                setPage(1);
              }}
            />
          </div>
        </div>
        <Table>
          <thead>
            <tr>
              <Th width={40}>#</Th>
              <Th>Location</Th>
              <Th>Public IP</Th>
              <Th>Status</Th>
              <Th>Admin State</Th>
              <Th>Clients</Th>
              <Th>Health</Th>
              <Th>Last seen</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 && (
              <TableEmpty colSpan={9} title="No nodes found" sub="Enroll a node to get started" />
            )}
            {paged.map((n, i) => {
              const s = staleness(n.lastSeenAt);
              return (
                <Tr key={n.id}>
                  <Td variant="num">{(page - 1) * pageSize + i + 1}</Td>
                  <Td>
                    <div
                      className="tbl-td--primary"
                      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                    >
                      <FlagImg cc={n.countryCode} /> {n.city}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>{n.countryName}</div>
                  </Td>
                  <Td variant="mono">
                    {n.publicIp}
                    <span style={{ color: "var(--text-4)" }}>:{n.listenPort}</span>
                  </Td>
                  <Td>
                    {s === "online" && <span className="badge badge-green">Online</span>}
                    {s === "stale" && <span className="badge badge-yellow">Stale</span>}
                    {s === "offline" && <span className="badge badge-red">Offline</span>}
                  </Td>
                  <Td>
                    {n.adminState === "active" && <span className="badge badge-gray">Active</span>}
                    {n.adminState === "maintenance" && (
                      <span className="badge badge-blue">Maintenance</span>
                    )}
                    {n.adminState === "draining" && (
                      <span className="badge badge-yellow">Draining</span>
                    )}
                    {n.adminState === "disabled" && (
                      <span className="badge badge-red">Disabled</span>
                    )}
                  </Td>
                  <Td>
                    <CapBar value={n.connectedClients} max={n.availableSlots} />
                  </Td>
                  <Td>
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
                  </Td>
                  <Td variant="muted">{timeAgo(n.lastSeenAt)} ago</Td>
                  <Td variant="actions">
                    <TableActions>
                      <ActionLink href={`/dashboard/vpn-nodes/${n.id}`} label="Open node" />
                      <ActionLink href={`/dashboard/vpn-nodes/${n.id}/logs`} label="View logs" />
                      <CopyActionButton value={n.publicIp} label="Copy IP" />
                      {n.adminState === "active" && (
                        <MutationActionButton
                          action="maintenance"
                          url={`/api/admin/nodes/${n.id}`}
                          label="Maintain"
                          variant="ghost"
                          confirm={`Put ${n.city} into maintenance mode? It will stop accepting new connections.`}
                        />
                      )}
                      {n.adminState === "maintenance" && (
                        <MutationActionButton
                          action="activate"
                          url={`/api/admin/nodes/${n.id}`}
                          label="Activate"
                          variant="success"
                          confirm={`Activate ${n.city}? It will resume accepting connections.`}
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
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </div>
    </>
  );
}
