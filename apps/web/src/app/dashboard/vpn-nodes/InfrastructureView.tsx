"use client";

import { useState } from "react";
import { FlagImg } from "../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../components/Table";
import { Pagination } from "../components/Pagination";
import {
  ActionLink,
  MutationActionButton,
  TableActions,
} from "../components/TableActions";
import { AddNodeModal } from "./VpnNodesView";

type Node = {
  id: string;
  city: string;
  countryCode: string;
  countryName: string;
  publicIp: string;
  listenPort: number;
  engine: string;
  hostname: string;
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
  handshakeAgeSeconds: number | null;
  wireguardPublicKey: string | null;
  enrolledAt: string;
  lastSeenAt: string;
};

type Pool = {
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

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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

function UtilBar({ used, total }: { used: number; total: number }) {
  const pct = total > 0 ? (used / total) * 100 : 0;
  const cls = pct > 90 ? "bad" : pct > 70 ? "warn" : "good";
  return (
    <div className="cap-bar">
      <div className="cap-track">
        <div className={`cap-fill ${cls}`} style={{ width: `${pct}%` }} />
      </div>
      <span style={{ fontSize: 11.5, color: "var(--text-3)", minWidth: 48, textAlign: "right" }}>
        {used}/{total}
      </span>
    </div>
  );
}

function nodeStateBadge(node: Node) {
  const status = staleness(node.lastSeenAt);
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {status === "online" && <span className="badge badge-green">Online</span>}
      {status === "stale" && <span className="badge badge-yellow">Stale</span>}
      {status === "offline" && <span className="badge badge-red">Offline</span>}
      {node.adminState === "active" && <span className="badge badge-gray">Active</span>}
      {node.adminState === "maintenance" && <span className="badge badge-blue">Maintenance</span>}
      {node.adminState === "draining" && <span className="badge badge-yellow">Draining</span>}
      {node.adminState === "disabled" && <span className="badge badge-red">Disabled</span>}
    </div>
  );
}

function nodeLogLabel(node: Node) {
  return `${node.countryCode.toLowerCase()}-${node.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function PingActionButton({ node }: { node: Node }) {
  const [state, setState] = useState<
    | { type: "idle" }
    | { type: "busy" }
    | { type: "ok"; latencyMs: number | null }
    | { type: "fail" }
  >({ type: "idle" });

  async function pingNode() {
    setState({ type: "busy" });
    try {
      const response = await fetch(`/api/admin/nodes/${node.id}/ping`, { method: "POST" });
      const payload = (await response.json()) as { online?: boolean; latencyMs?: number | null };
      if (response.ok && payload.online) {
        setState({ type: "ok", latencyMs: payload.latencyMs ?? null });
        return;
      }
      setState({ type: "fail" });
    } catch {
      setState({ type: "fail" });
    }
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        onClick={pingNode}
        disabled={state.type === "busy"}
      >
        {state.type === "busy" ? "Pinging..." : "Ping node"}
      </button>
      {state.type === "ok" && (
        <span className="badge badge-green">
          Online{state.latencyMs !== null ? ` ${state.latencyMs}ms` : ""}
        </span>
      )}
      {state.type === "fail" && (
        <ActionLink href={`/dashboard/activity?node=${nodeLogLabel(node)}`} label="Ping failed - open logs" />
      )}
    </>
  );
}

export default function InfrastructureView({ nodes, pools }: { nodes: Node[]; pools: Pool[] }) {
  const [tab, setTab] = useState<"nodes" | "pools">("nodes");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showModal, setShowModal] = useState(false);

  const onlineCount = nodes.filter((node) => staleness(node.lastSeenAt) === "online").length;
  const staleCount = nodes.filter((node) => staleness(node.lastSeenAt) === "stale").length;
  const activePools = pools.filter((pool) => pool.status === "active").length;
  const exhaustedPools = pools.filter((pool) => pool.status === "exhausted").length;
  const totalIps = pools.reduce((sum, pool) => sum + pool.totalIps, 0);
  const assignedIps = pools.reduce((sum, pool) => sum + pool.assignedIps, 0);
  const utilPct = totalIps > 0 ? Math.round((assignedIps / totalIps) * 100) : 0;

  const filteredNodes = nodes.filter((node) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      node.city.toLowerCase().includes(q) ||
      node.publicIp.includes(q) ||
      node.countryName.toLowerCase().includes(q);
    const state = staleness(node.lastSeenAt);
    const matchStatus =
      statusFilter === "all" || statusFilter === state || statusFilter === node.adminState;
    return matchSearch && matchStatus;
  });

  const filteredPools = pools.filter((pool) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      pool.name.toLowerCase().includes(q) ||
      pool.cidr.includes(q) ||
      pool.gateway.includes(q) ||
      pool.region.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || statusFilter === pool.status;
    return matchSearch && matchStatus;
  });

  const filtered = tab === "nodes" ? filteredNodes : filteredPools;
  const pagedNodes = filteredNodes.slice((page - 1) * pageSize, page * pageSize);
  const pagedPools = filteredPools.slice((page - 1) * pageSize, page * pageSize);

  function resetFilters(nextTab: "nodes" | "pools") {
    setTab(nextTab);
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  return (
    <>
      {showModal && <AddNodeModal onClose={() => setShowModal(false)} />}

      <div className="card">
        <div className="table-toolbar">
          <div className="table-toolbar-main">
            <div className="table-controls">
              <div
                style={{
                  display: "flex",
                  gap: 4,
                  padding: 3,
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r-md)",
                }}
              >
                {(["nodes", "pools"] as const).map((nextTab) => (
                  <button
                    key={nextTab}
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => resetFilters(nextTab)}
                    style={{
                      background: tab === nextTab ? "var(--surface-3)" : "transparent",
                      color: tab === nextTab ? "var(--text-1)" : "var(--text-3)",
                    }}
                  >
                    {nextTab === "nodes" ? "Nodes" : "IP pools"}
                  </button>
                ))}
              </div>
              <input
                className="input input-search"
                placeholder={
                  tab === "nodes" ? "Search city, IP, country..." : "Search pool, CIDR, gateway..."
                }
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
              <select
                className="select"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                {tab === "nodes" ? (
                  <>
                    <option value="all">All node states</option>
                    <option value="online">Online</option>
                    <option value="stale">Stale</option>
                    <option value="offline">Offline</option>
                    <option value="active">Active</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="draining">Draining</option>
                    <option value="disabled">Disabled</option>
                  </>
                ) : (
                  <>
                    <option value="all">All pool states</option>
                    <option value="active">Active</option>
                    <option value="reserved">Reserved</option>
                    <option value="exhausted">Exhausted</option>
                  </>
                )}
              </select>
              <div className="tbl-stats">
                {tab === "nodes" ? (
                  <>
                    <span className="tbl-stat">
                      <span className="tbl-stat-val green">{onlineCount}</span> online
                    </span>
                    <span className="tbl-stat">
                      <span className="tbl-stat-val yellow">{staleCount}</span> stale
                    </span>
                    <span className="tbl-stat">
                      <span className="tbl-stat-val">{nodes.length}</span> nodes
                    </span>
                  </>
                ) : (
                  <>
                    <span className="tbl-stat">
                      <span className="tbl-stat-val green">{activePools}</span> active
                    </span>
                    <span className="tbl-stat">
                      <span className="tbl-stat-val red">{exhaustedPools}</span> exhausted
                    </span>
                    <span className="tbl-stat">
                      <span className="tbl-stat-val">{utilPct}%</span> IP util
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="table-toolbar-footer">
            {tab === "nodes" && (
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
            )}
            <Pagination
              page={page}
              pageSize={pageSize}
              total={filtered.length}
              onPage={setPage}
              onPageSize={(nextPageSize) => {
                setPageSize(nextPageSize);
                setPage(1);
              }}
            />
          </div>
        </div>
        {tab === "nodes" ? <NodesTable nodes={pagedNodes} offset={(page - 1) * pageSize} /> : null}
        {tab === "pools" ? <PoolsTable pools={pagedPools} offset={(page - 1) * pageSize} /> : null}
      </div>
    </>
  );
}

function NodesTable({ nodes, offset }: { nodes: Node[]; offset: number }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th width={40}>#</Th>
          <Th>Node</Th>
          <Th>Public endpoint</Th>
          <Th>State</Th>
          <Th>Client capacity</Th>
          <Th>Health</Th>
          <Th>Last seen</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {nodes.length === 0 && (
          <TableEmpty colSpan={8} title="No nodes found" sub="Enroll a node to get started" />
        )}
        {nodes.map((node, index) => (
          <Tr key={node.id}>
            <Td variant="num">{offset + index + 1}</Td>
            <Td>
              <div
                className="tbl-td--primary"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <FlagImg cc={node.countryCode} /> {node.city}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>{node.countryName}</div>
            </Td>
            <Td variant="mono">
              {node.publicIp}
              <span style={{ color: "var(--text-4)" }}>:{node.listenPort}</span>
            </Td>
            <Td>{nodeStateBadge(node)}</Td>
            <Td>
              <CapBar value={node.connectedClients} max={node.availableSlots} />
            </Td>
            <Td>
              <div className="health-row" style={{ gap: 10 }}>
                {node.cpuLoadPct !== null && (
                  <div className="h-metric">
                    <div
                      className="h-metric-v"
                      style={{
                        color:
                          node.cpuLoadPct > 80
                            ? "var(--red)"
                            : node.cpuLoadPct > 60
                              ? "var(--yellow)"
                              : "var(--text-1)",
                      }}
                    >
                      {node.cpuLoadPct}%
                    </div>
                    <div className="h-metric-k">CPU</div>
                  </div>
                )}
                {node.memoryUsedPct !== null && (
                  <div className="h-metric">
                    <div className="h-metric-v">{node.memoryUsedPct}%</div>
                    <div className="h-metric-k">RAM</div>
                  </div>
                )}
                {node.latencyMs !== null && (
                  <div className="h-metric">
                    <div className="h-metric-v">{node.latencyMs}ms</div>
                    <div className="h-metric-k">RTT</div>
                  </div>
                )}
              </div>
            </Td>
            <Td variant="muted">{timeAgo(node.lastSeenAt)} ago</Td>
            <Td variant="actions">
              <TableActions>
                <ActionLink href={`/dashboard/vpn-nodes/${node.id}`} label="Open node details" />
                <PingActionButton node={node} />
                {node.adminState === "active" && (
                  <MutationActionButton
                    action="maintenance"
                    url={`/api/admin/nodes/${node.id}`}
                    label="Maintain"
                    variant="ghost"
                    confirm={`Put ${node.city} into maintenance mode? It will stop accepting new connections.`}
                  />
                )}
                {node.adminState === "maintenance" && (
                  <MutationActionButton
                    action="activate"
                    url={`/api/admin/nodes/${node.id}`}
                    label="Activate"
                    variant="success"
                    confirm={`Activate ${node.city}? It will resume accepting connections.`}
                  />
                )}
                {node.adminState !== "disabled" && node.adminState !== "draining" && (
                  <MutationActionButton
                    action="drain"
                    url={`/api/admin/nodes/${node.id}`}
                    label="Drain"
                    variant="danger"
                    confirm={`Drain ${node.city}?`}
                  />
                )}
              </TableActions>
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}

function PoolsTable({ pools, offset }: { pools: Pool[]; offset: number }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th width={40}>#</Th>
          <Th>Pool</Th>
          <Th>CIDR</Th>
          <Th>Gateway</Th>
          <Th>Region</Th>
          <Th>Status</Th>
          <Th>Address usage</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {pools.length === 0 && <TableEmpty colSpan={8} title="No IP pools found" />}
        {pools.map((pool, index) => (
          <Tr key={pool.id}>
            <Td variant="num">{offset + index + 1}</Td>
            <Td variant="primary">{pool.name}</Td>
            <Td variant="mono">{pool.cidr}</Td>
            <Td variant="mono" style={{ color: "var(--text-3)" }}>
              {pool.gateway}
            </Td>
            <Td>
              {pool.region ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <FlagImg cc={pool.countryCode} />
                  <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                    {pool.region.toUpperCase()}
                  </span>
                </span>
              ) : (
                <span className="tbl-td--muted">-</span>
              )}
              <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                Created {formatDate(pool.createdAt)}
              </div>
            </Td>
            <Td>
              {pool.status === "active" && <span className="badge badge-green">Active</span>}
              {pool.status === "reserved" && <span className="badge badge-blue">Reserved</span>}
              {pool.status === "exhausted" && <span className="badge badge-red">Exhausted</span>}
            </Td>
            <Td style={{ minWidth: 160 }}>
              <UtilBar used={pool.assignedIps} total={pool.totalIps} />
            </Td>
            <Td variant="actions">
              <TableActions>
                {pool.status === "reserved" && (
                  <MutationActionButton
                    action="activate"
                    url={`/api/admin/ip-pools/${pool.id}`}
                    label="Activate"
                    variant="success"
                    confirm={`Activate pool ${pool.name}? It will start being used for device assignments.`}
                  />
                )}
                {pool.status === "active" && (
                  <MutationActionButton
                    action="reserve"
                    url={`/api/admin/ip-pools/${pool.id}`}
                    label="Reserve"
                    variant="ghost"
                    confirm={`Reserve pool ${pool.name}? It will stop accepting new assignments.`}
                  />
                )}
              </TableActions>
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
