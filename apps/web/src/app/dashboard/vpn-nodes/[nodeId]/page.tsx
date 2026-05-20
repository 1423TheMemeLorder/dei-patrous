import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetchJson } from "../../../_lib/auth";
import { FlagImg } from "../../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../../components/Table";
import { MutationActionButton } from "../../components/TableActions";

export const metadata: Metadata = {
  title: "Node Detail",
};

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

type Event = {
  id: string;
  type: string;
  severity: string;
  message: string;
  nodeLabel: string | null;
  clientEmail: string | null;
  sourceIp: string | null;
  createdAt: string;
};

function timeAgo(iso: string | null) {
  if (!iso) return "Never";
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function formatDateTime(iso: string | null) {
  if (!iso) return "N/A";
  return new Date(iso).toLocaleString("en-US", {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function staleness(lastSeenAt: string, staleAfterSeconds: number): "online" | "stale" | "offline" {
  const secs = (Date.now() - new Date(lastSeenAt).getTime()) / 1000;
  if (secs < staleAfterSeconds) return "online";
  if (secs < Math.max(600, staleAfterSeconds * 4)) return "stale";
  return "offline";
}

function nodeLogLabel(node: Node) {
  return `${node.countryCode.toLowerCase()}-${node.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function statusBadge(node: Node, staleAfterSeconds: number) {
  const status = staleness(node.lastSeenAt, staleAfterSeconds);
  if (status === "online") return <span className="badge badge-green">Online</span>;
  if (status === "stale") return <span className="badge badge-yellow">Stale</span>;
  return <span className="badge badge-red">Offline</span>;
}

function adminBadge(adminState: string) {
  if (adminState === "active") return <span className="badge badge-gray">Active</span>;
  if (adminState === "maintenance") return <span className="badge badge-blue">Maintenance</span>;
  if (adminState === "draining") return <span className="badge badge-yellow">Draining</span>;
  if (adminState === "disabled") return <span className="badge badge-red">Disabled</span>;
  return <span className="badge badge-gray">{titleCase(adminState)}</span>;
}

function severityBadge(severity: string) {
  if (severity === "error") return <span className="badge badge-red">Error</span>;
  if (severity === "warn") return <span className="badge badge-yellow">Warn</span>;
  return <span className="badge badge-blue">Info</span>;
}

function metricValue(value: number | null, suffix = "") {
  return value === null ? "N/A" : `${value}${suffix}`;
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="node-detail-row">
      <span className="node-detail-key">{label}</span>
      <span className="node-detail-value">{value}</span>
    </div>
  );
}

export default async function NodeDetailPage({
  params,
}: {
  params: Promise<{ nodeId: string }>;
}) {
  const { nodeId } = await params;
  const [nodeData, activityData, settingsData] = await Promise.all([
    apiFetchJson<{ nodes: Node[] }>("/vpn/nodes", { nodes: [] }),
    apiFetchJson<{ events: Event[] }>("/activity", { events: [] }),
    apiFetchJson<{ settings: { nodeStaleAfterSeconds: number } }>("/settings", {
      settings: { nodeStaleAfterSeconds: Number(process.env.NODE_STALE_AFTER_SECONDS ?? 90) },
    }),
  ]);

  const node = nodeData.nodes.find((entry) => entry.id === nodeId);
  if (!node) {
    notFound();
  }

  const logLabel = nodeLogLabel(node);
  const staleAfterSeconds = settingsData.settings.nodeStaleAfterSeconds;
  const totalSlots = node.availableSlots + node.connectedClients;
  const capacityPct = totalSlots > 0 ? Math.round((node.connectedClients / totalSlots) * 100) : 0;
  const relatedEvents = activityData.events
    .filter(
      (event) =>
        event.nodeLabel === logLabel ||
        event.sourceIp === node.publicIp ||
        event.message.toLowerCase().includes(node.hostname.toLowerCase()) ||
        event.message.toLowerCase().includes(node.city.toLowerCase()),
    )
    .slice(0, 12);

  return (
    <div className="app-content node-page">
      <nav className="client-nav">
        <Link href="/dashboard/vpn-nodes" className="client-nav-back">
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          Network
        </Link>
        <span className="client-nav-sep">/</span>
        <span className="client-nav-current">{node.hostname}</span>
      </nav>

      <section className="node-hero">
        <div className="node-hero-main">
          <div className="node-flag">
            <FlagImg cc={node.countryCode} size={30} />
          </div>
          <div className="node-hero-copy">
            <div className="node-eyebrow">{node.id}</div>
            <h1 className="node-title">
              {node.city}, {node.countryName}
            </h1>
            <div className="node-meta">
              <span>{node.hostname}</span>
              <span className="client-meta-dot" />
              <span className="node-mono">
                {node.publicIp}:{node.listenPort}
              </span>
              <span className="client-meta-dot" />
              <span>Last heartbeat {timeAgo(node.lastSeenAt)}</span>
            </div>
            <div className="node-badges">
              {statusBadge(node, staleAfterSeconds)}
              {adminBadge(node.adminState)}
              <span className="badge badge-gray">{node.engine}</span>
            </div>
          </div>
        </div>
        <div className="node-actions">
          <Link href={`/dashboard/activity?node=${logLabel}`} className="btn btn-secondary btn-sm">
            View logs
          </Link>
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
        </div>
      </section>

      <section className="node-metrics">
        <div className="node-metric">
          <span className="node-metric-label">Clients</span>
          <strong>{node.connectedClients}</strong>
          <span>{node.availableSlots} open slots</span>
        </div>
        <div className="node-metric">
          <span className="node-metric-label">Capacity</span>
          <strong>{capacityPct}%</strong>
          <div className="cap-track">
            <div className="cap-fill neutral" style={{ width: `${capacityPct}%` }} />
          </div>
        </div>
        <div className="node-metric">
          <span className="node-metric-label">CPU / RAM</span>
          <strong>
            {metricValue(node.cpuLoadPct, "%")} / {metricValue(node.memoryUsedPct, "%")}
          </strong>
          <span>Agent {node.agentVersion}</span>
        </div>
        <div className="node-metric">
          <span className="node-metric-label">Network</span>
          <strong>{metricValue(node.latencyMs, "ms")}</strong>
          <span>
            Rx {metricValue(node.rxMbps, " Mbps")} / Tx {metricValue(node.txMbps, " Mbps")}
          </span>
        </div>
      </section>

      <section className="grid-2 node-grid">
        <article className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Technical data</div>
              <div className="card-sub">Runtime identity, WireGuard, and heartbeat values</div>
            </div>
          </div>
          <div className="card-body node-detail-stack">
            <DetailRow label="Hostname" value={node.hostname} />
            <DetailRow
              label="Public endpoint"
              value={
                <span className="node-mono">
                  {node.publicIp}:{node.listenPort}
                </span>
              }
            />
            <DetailRow
              label="WireGuard key"
              value={<span className="node-mono">{node.wireguardPublicKey ?? "N/A"}</span>}
            />
            <DetailRow label="Engine" value={`${node.engine} / agent ${node.agentVersion}`} />
            <DetailRow label="Packet loss" value={metricValue(node.packetLossPct, "%")} />
            <DetailRow
              label="Handshake age"
              value={node.handshakeAgeSeconds === null ? "N/A" : `${node.handshakeAgeSeconds}s`}
            />
            <DetailRow label="Enrolled" value={formatDateTime(node.enrolledAt)} />
            <DetailRow label="Last heartbeat" value={formatDateTime(node.lastSeenAt)} />
          </div>
        </article>

        <article className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Operational checks</div>
              <div className="card-sub">What to inspect when users report VPN issues</div>
            </div>
          </div>
          <div className="card-body">
            <div className="node-check-list">
              <div className="node-check">
                <span
                  className={
                    staleness(node.lastSeenAt, staleAfterSeconds) === "online" ? "dot dot-green" : "dot dot-yellow"
                  }
                />
                Heartbeat is {staleness(node.lastSeenAt, staleAfterSeconds)}; stale nodes should be checked for agent
                service health.
              </div>
              <div className="node-check">
                <span className={capacityPct > 85 ? "dot dot-yellow" : "dot dot-green"} />
                Capacity is {capacityPct}%; drain or enroll capacity before the node saturates.
              </div>
              <div className="node-check">
                <span
                  className={(node.packetLossPct ?? 0) > 2 ? "dot dot-yellow" : "dot dot-green"}
                />
                Packet loss is {metricValue(node.packetLossPct, "%")}; persistent loss affects
                tunnel quality.
              </div>
              <div className="node-check">
                <span className={node.wireguardPublicKey ? "dot dot-green" : "dot dot-red"} />
                WireGuard public key is {node.wireguardPublicKey ? "present" : "missing"}.
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="card">
        <div className="table-toolbar">
          <div className="table-toolbar-footer">
            <Link href={`/dashboard/activity?node=${logLabel}`} className="btn btn-ghost btn-sm">
              Open full log
            </Link>
          </div>
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Time</Th>
              <Th>Severity</Th>
              <Th>Type</Th>
              <Th>Message</Th>
              <Th>Client</Th>
              <Th>Source IP</Th>
            </tr>
          </thead>
          <tbody>
            {relatedEvents.length === 0 && (
              <TableEmpty
                colSpan={6}
                title="No correlated events"
                sub="Node-specific events will appear here as the agent reports activity."
              />
            )}
            {relatedEvents.map((event) => (
              <Tr key={event.id}>
                <Td variant="muted">{timeAgo(event.createdAt)}</Td>
                <Td>{severityBadge(event.severity)}</Td>
                <Td>
                  <span className="badge badge-gray">{titleCase(event.type)}</span>
                </Td>
                <Td style={{ maxWidth: 420 }}>
                  <span className="truncate" style={{ display: "block" }}>
                    {event.message}
                  </span>
                </Td>
                <Td variant="muted">{event.clientEmail ?? "N/A"}</Td>
                <Td variant="mono">{event.sourceIp ?? "N/A"}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </section>
    </div>
  );
}
