"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Pagination } from "../components/Pagination";
import { ActionLink, CopyActionButton, MutationActionButton, TableActions } from "../components/TableActions";

type VpnNode = {
  agentVersion: string;
  adminState: string;
  availableSlots: number;
  city: string;
  connectedClients: number;
  countryCode: string;
  countryName: string;
  cpuLoadPct: number | null;
  handshakeAgeSeconds: number | null;
  hostname?: string;
  id: string;
  lastSeenAt: string;
  latencyMs: number | null;
  memoryUsedPct: number | null;
  packetLossPct: number | null;
  publicIp: string;
  rxMbps: number | null;
  status: "online" | "stale";
  txMbps: number | null;
};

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

function pct(value: number | null) {
  return value == null ? "—" : `${Math.round(value)}%`;
}

function mbps(value: number | null) {
  return value == null ? "—" : `${value.toFixed(1)} Mbps`;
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

function AddNodeModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-head">
          <div>
            <h2 className="modal-title">Bootstrap a new node</h2>
            <p className="modal-desc">
              Generate a one-time installer for a country server — installs WireGuard, locks down
              permissions, and auto-enrolls the node into the control plane.
            </p>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form className="modal-body" action="/api/node-installer" method="get">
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
          <div className="modal-footer">
            <button className="dash-btn" type="button" onClick={onClose}>Cancel</button>
            <button className="dash-btn primary" type="submit">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download installer script
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function VpnNodesView({ nodes }: { nodes: VpnNode[] }) {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search") ?? "";
  const statusQuery = searchParams.get("status") ?? "";
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const onlineCount = nodes.filter((n) => n.status === "online").length;
  const staleCount = nodes.filter((n) => n.status === "stale").length;
  const coveredRegions = new Set(nodes.map((n) => `${n.countryCode}-${n.city}`)).size;
  const totalClients = nodes.reduce((sum, n) => sum + n.connectedClients, 0);
  const totalSlots = nodes.reduce((s, n) => s + n.availableSlots + n.connectedClients, 0);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return nodes.filter((n) => {
      const matchSearch =
        !q ||
        n.city.toLowerCase().includes(q) ||
        n.countryName.toLowerCase().includes(q) ||
        (n.hostname?.toLowerCase().includes(q) ?? false) ||
        n.publicIp.toLowerCase().includes(q);
      const matchStatus = !statusFilter || n.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [nodes, search, statusFilter]);

  useEffect(() => { setSearch(searchQuery); }, [searchQuery]);
  useEffect(() => { setStatusFilter(statusQuery); }, [statusQuery]);
  useEffect(() => { setPage(1); }, [search, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      {/* Top bar */}
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span>Infrastructure</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">VPN Nodes</span>
        </div>
        <div className="dash-topbar-actions">
          {nodes.length > 0 && (
            <span className={`dash-pill ${onlineCount === nodes.length ? "green" : "amber"}`}>
              <span className="dash-pill-dot" />
              {onlineCount}/{nodes.length} online
            </span>
          )}
          {nodes.length > 0 && (
            <span className="dash-pill">
              {totalSlots.toLocaleString()} slots
            </span>
          )}
          <button className="dash-btn primary" type="button" onClick={() => setModalOpen(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add node
          </button>
        </div>
      </div>

      {/* Page body */}
      <div className="dash-page">
        <div className="dash-card">
          <div className="tbl-insights">
            <div className="tbl-insight">
              <span className="tbl-insight-label">Coverage points</span>
              <span className="tbl-insight-value">{coveredRegions}</span>
              <span className="tbl-insight-note">live city-level VPN exit locations</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Active sessions</span>
              <span className="tbl-insight-value">{totalClients}</span>
              <span className="tbl-insight-note">client tunnels currently attached</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Stale nodes</span>
              <span className="tbl-insight-value">{staleCount}</span>
              <span className="tbl-insight-note">servers missing recent heartbeat windows</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Capacity pool</span>
              <span className="tbl-insight-value">{totalSlots}</span>
              <span className="tbl-insight-note">combined client slots across the fleet</span>
            </div>
          </div>
          {/* Toolbar */}
          <div className="tbl-toolbar">
            <div className="tbl-search-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                className="tbl-search"
                placeholder="Search city, country, IP…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="tbl-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="online">Online</option>
              <option value="stale">Stale</option>
            </select>
            <span className="tbl-count">{filtered.length} of {nodes.length}</span>
          </div>

          <div className="dash-table-wrap">
            {nodes.length === 0 ? (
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
                  Click <strong>Add node</strong> above to generate an installer script for your
                  first country server.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <strong>No nodes match your filters</strong>
                <p>Try adjusting the search or status filter.</p>
              </div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th className="tbl-num">#</th>
                    <th>Location</th>
                    <th>Public IP</th>
                    <th>Status</th>
                    <th className="col-lg">Clients</th>
                    <th>Capacity</th>
                    <th className="col-xl">Health</th>
                    <th className="col-lg">Agent</th>
                    <th className="col-md">Last seen</th>
                    <th className="tbl-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((node, i) => (
                    <tr key={node.id}>
                      <td className="tbl-num">{(page - 1) * pageSize + i + 1}</td>
                      <td>
                        <div className="d-cell-region">
                          <span style={{ fontSize: "1.35rem", lineHeight: 1, flexShrink: 0 }}>{flagEmoji(node.countryCode)}</span>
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
                      <td className="col-lg">{node.connectedClients}</td>
                      <td><SlotBar used={node.connectedClients} free={node.availableSlots} /></td>
                      <td className="col-xl">
                        <div>
                          <div className="d-city">CPU {pct(node.cpuLoadPct)} · RAM {pct(node.memoryUsedPct)}</div>
                          <div className="d-country">
                            RTT {node.latencyMs == null ? "—" : `${node.latencyMs} ms`} · Loss {node.packetLossPct == null ? "—" : `${node.packetLossPct.toFixed(1)}%`} · {mbps(node.txMbps)} up
                          </div>
                        </div>
                      </td>
                      <td className="col-lg">
                        <div>
                          <div><span className="d-ver">v{node.agentVersion}</span></div>
                          <div className="d-country">{node.adminState}</div>
                        </div>
                      </td>
                      <td className="col-md"><span className="d-ago">{timeAgo(node.lastSeenAt)}</span></td>
                      <td className="tbl-actions-col">
                        <TableActions>
                          <MutationActionButton
                            body={{ action: node.adminState === "active" ? "maintenance" : "activate" }}
                            busyLabel="Saving…"
                            endpoint={`/api/admin/nodes/${node.id}`}
                            label={node.adminState === "active" ? "Maintain" : "Activate"}
                          />
                          <ActionLink
                            href={`/dashboard/activity?search=${encodeURIComponent(node.hostname ?? node.publicIp)}`}
                            label="Activity"
                          />
                          <CopyActionButton value={node.publicIp} label="IP" />
                        </TableActions>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {filtered.length > 0 && (
            <Pagination
              page={page}
              total={filtered.length}
              pageSize={pageSize}
              onPage={setPage}
              onPageSize={(s) => { setPageSize(s); setPage(1); }}
            />
          )}
        </div>
      </div>

      {/* Modal */}
      {modalOpen && <AddNodeModal onClose={() => setModalOpen(false)} />}
    </>
  );
}
