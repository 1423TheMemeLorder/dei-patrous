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
import { AddNodeModal } from "./VpnNodesView";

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

type ResourceRow =
  | {
      key: string;
      type: "node";
      node: Node;
      pool?: never;
    }
  | {
      key: string;
      type: "pool";
      node?: never;
      pool: Pool;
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

function rowTime(row: ResourceRow) {
  return new Date(row.type === "node" ? row.node.lastSeenAt : row.pool.createdAt).getTime();
}

export default function InfrastructureView({ nodes, pools }: { nodes: Node[]; pools: Pool[] }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showModal, setShowModal] = useState(false);

  const rows: ResourceRow[] = [
    ...nodes.map((node) => ({ key: `node-${node.id}`, type: "node" as const, node })),
    ...pools.map((pool) => ({ key: `pool-${pool.id}`, type: "pool" as const, pool })),
  ].sort((a, b) => rowTime(b) - rowTime(a));

  const filtered = rows.filter((row) => {
    const q = search.toLowerCase();
    const matchType = typeFilter === "all" || row.type === typeFilter;
    const matchSearch =
      !q ||
      (row.type === "node" &&
        (row.node.city.toLowerCase().includes(q) ||
          row.node.publicIp.includes(q) ||
          row.node.countryName.toLowerCase().includes(q))) ||
      (row.type === "pool" &&
        (row.pool.name.toLowerCase().includes(q) ||
          row.pool.cidr.includes(q) ||
          row.pool.gateway.includes(q) ||
          row.pool.region.toLowerCase().includes(q)));
    const nodeState = row.type === "node" ? staleness(row.node.lastSeenAt) : null;
    const matchStatus =
      statusFilter === "all" ||
      (row.type === "node" &&
        (statusFilter === nodeState || statusFilter === row.node.adminState)) ||
      (row.type === "pool" && statusFilter === row.pool.status);

    return matchType && matchSearch && matchStatus;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const onlineCount = nodes.filter((n) => staleness(n.lastSeenAt) === "online").length;
  const staleCount = nodes.filter((n) => staleness(n.lastSeenAt) === "stale").length;
  const activePools = pools.filter((p) => p.status === "active").length;
  const exhaustedPools = pools.filter((p) => p.status === "exhausted").length;
  const totalIps = pools.reduce((s, p) => s + p.totalIps, 0);
  const assignedIps = pools.reduce((s, p) => s + p.assignedIps, 0);
  const utilPct = totalIps > 0 ? Math.round((assignedIps / totalIps) * 100) : 0;

  return (
    <>
      {showModal && <AddNodeModal onClose={() => setShowModal(false)} />}

      <div className="card">
        <div className="card-hdr">
          <div className="filters-bar" style={{ margin: 0, flex: 1 }}>
            <div style={{ minWidth: 190 }}>
              <div className="card-title">Nodes & IP pools</div>
              <div className="card-sub">
                Infrastructure resources, capacity, and routing inventory
              </div>
            </div>
            <input
              className="input input-search"
              placeholder="Search city, IP, CIDR, pool..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <select
              className="select"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All resources</option>
              <option value="node">Nodes</option>
              <option value="pool">IP pools</option>
            </select>
            <select
              className="select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All states</option>
              <option value="online">Node: online</option>
              <option value="stale">Node: stale</option>
              <option value="offline">Node: offline</option>
              <option value="active">Active</option>
              <option value="maintenance">Node: maintenance</option>
              <option value="draining">Node: draining</option>
              <option value="disabled">Node: disabled</option>
              <option value="reserved">Pool: reserved</option>
              <option value="exhausted">Pool: exhausted</option>
            </select>
            <div className="tbl-stats">
              <span className="tbl-stat">
                <span className="tbl-stat-val green">{onlineCount}</span> online
              </span>
              <span className="tbl-stat">
                <span className="tbl-stat-val yellow">{staleCount}</span> stale
              </span>
              <span className="tbl-stat">
                <span className="tbl-stat-val green">{activePools}</span> active pools
              </span>
              <span className="tbl-stat">
                <span className="tbl-stat-val red">{exhaustedPools}</span> exhausted
              </span>
              <span className="tbl-stat">
                <span className="tbl-stat-val">{utilPct}%</span> IP util
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowModal(true)}
          >
            <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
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
        <Table>
          <thead>
            <tr>
              <Th width={40}>#</Th>
              <Th>Resource</Th>
              <Th>Network</Th>
              <Th>State</Th>
              <Th>Capacity</Th>
              <Th>Telemetry</Th>
              <Th>Updated</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 && (
              <TableEmpty
                colSpan={8}
                title="No infrastructure resources found"
                sub="Try adjusting your filters"
              />
            )}
            {paged.map((row, i) =>
              row.type === "node" ? (
                <NodeResourceRow
                  key={row.key}
                  index={(page - 1) * pageSize + i + 1}
                  node={row.node}
                />
              ) : (
                <PoolResourceRow
                  key={row.key}
                  index={(page - 1) * pageSize + i + 1}
                  pool={row.pool}
                />
              ),
            )}
          </tbody>
        </Table>
      </div>
    </>
  );
}

function NodeResourceRow({ index, node }: { index: number; node: Node }) {
  const status = staleness(node.lastSeenAt);

  return (
    <Tr>
      <Td variant="num">{index}</Td>
      <Td>
        <div
          className="tbl-td--primary"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <FlagImg cc={node.countryCode} /> {node.city}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>
          <span className="badge badge-blue" style={{ marginRight: 6 }}>
            Node
          </span>
          {node.countryName}
        </div>
      </Td>
      <Td variant="mono">
        {node.publicIp}
        <span style={{ color: "var(--text-4)" }}>:{node.listenPort}</span>
      </Td>
      <Td>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {status === "online" && <span className="badge badge-green">Online</span>}
          {status === "stale" && <span className="badge badge-yellow">Stale</span>}
          {status === "offline" && <span className="badge badge-red">Offline</span>}
          {node.adminState === "active" && <span className="badge badge-gray">Active</span>}
          {node.adminState === "maintenance" && (
            <span className="badge badge-blue">Maintenance</span>
          )}
          {node.adminState === "draining" && <span className="badge badge-yellow">Draining</span>}
          {node.adminState === "disabled" && <span className="badge badge-red">Disabled</span>}
        </div>
      </Td>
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
          <CopyActionButton value={node.publicIp} label="Copy IP" />
          <ActionLink href={`/dashboard/activity?node=${node.id}`} label="Logs" />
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
  );
}

function PoolResourceRow({ index, pool }: { index: number; pool: Pool }) {
  return (
    <Tr>
      <Td variant="num">{index}</Td>
      <Td>
        <div
          className="tbl-td--primary"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <FlagImg cc={pool.countryCode} /> {pool.name}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>
          <span className="badge badge-purple" style={{ marginRight: 6 }}>
            IP pool
          </span>
          {pool.region || "Unmapped"}
        </div>
      </Td>
      <Td>
        <div className="tbl-td--primary" style={{ fontFamily: "var(--font-mono)" }}>
          {pool.cidr}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>
          Gateway {pool.gateway}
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
      <Td variant="muted">Address allocation</Td>
      <Td variant="muted">{formatDate(pool.createdAt)}</Td>
      <Td variant="actions">
        <TableActions>
          <CopyActionButton value={pool.cidr} label="Copy CIDR" />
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
          {pool.status !== "exhausted" && (
            <MutationActionButton
              action="exhaust"
              url={`/api/admin/ip-pools/${pool.id}`}
              label="Exhaust"
              variant="danger"
              confirm={`Mark ${pool.name} as exhausted?`}
            />
          )}
        </TableActions>
      </Td>
    </Tr>
  );
}
