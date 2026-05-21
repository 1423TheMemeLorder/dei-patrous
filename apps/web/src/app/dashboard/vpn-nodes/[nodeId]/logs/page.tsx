import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetchJson } from "../../../../_lib/auth";
import { Table, TableEmpty, Td, Th, Tr } from "../../../../components/Table";

export const metadata: Metadata = {
  title: "Node Logs",
};

type Node = {
  city: string;
  countryCode: string;
  hostname: string;
  id: string;
  publicIp: string;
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

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function severityBadge(severity: string) {
  if (severity === "error") return <span className="badge badge-red">Error</span>;
  if (severity === "warn") return <span className="badge badge-yellow">Warn</span>;
  return <span className="badge badge-blue">Info</span>;
}

function nodeLogLabel(node: Node) {
  return `${node.countryCode.toLowerCase()}-${node.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

export default async function NodeLogsPage({
  params,
}: {
  params: Promise<{ nodeId: string }>;
}) {
  const { nodeId } = await params;
  const [nodeData, activityData] = await Promise.all([
    apiFetchJson<{ nodes: Node[] }>("/vpn/nodes", { nodes: [] }),
    apiFetchJson<{ events: Event[] }>("/activity", { events: [] }),
  ]);

  const node = nodeData.nodes.find((entry) => entry.id === nodeId);
  if (!node) notFound();

  const logLabel = nodeLogLabel(node);
  const events = activityData.events.filter(
    (event) =>
      event.nodeLabel === logLabel ||
      event.sourceIp === node.publicIp ||
      event.message.toLowerCase().includes(node.hostname.toLowerCase()) ||
      event.message.toLowerCase().includes(node.city.toLowerCase()),
  );
  const errorCount = events.filter((event) => event.severity === "error").length;
  const warnCount = events.filter((event) => event.severity === "warn").length;
  const adminCount = events.filter((event) => event.type === "admin").length;
  const heartbeatCount = events.filter((event) => event.type === "heartbeat").length;

  return (
    <div className="app-content node-page">
      <nav className="client-nav">
        <Link href={`/dashboard/vpn-nodes/${node.id}`} className="client-nav-back">
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          Node details
        </Link>
        <span className="client-nav-sep">/</span>
        <span className="client-nav-current">Logs</span>
      </nav>

      <section className="node-log-header">
        <div>
          <div className="node-eyebrow">{node.id}</div>
          <h1 className="node-title">{node.hostname} logs</h1>
          <div className="node-meta">
            <span>{node.publicIp}</span>
            <span className="client-meta-dot" />
            <span>{logLabel}</span>
          </div>
        </div>
      </section>

      <section className="node-metrics">
        <div className="node-metric">
          <span className="node-metric-label">Events</span>
          <strong>{events.length}</strong>
          <span>correlated records</span>
        </div>
        <div className="node-metric">
          <span className="node-metric-label">Warnings</span>
          <strong>{warnCount}</strong>
          <span>{errorCount} errors</span>
        </div>
        <div className="node-metric">
          <span className="node-metric-label">Admin changes</span>
          <strong>{adminCount}</strong>
          <span>state and operator events</span>
        </div>
        <div className="node-metric">
          <span className="node-metric-label">Heartbeats</span>
          <strong>{heartbeatCount}</strong>
          <span>agent health reports</span>
        </div>
      </section>

      <section className="card">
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
            {events.length === 0 && (
              <TableEmpty
                colSpan={6}
                title="No correlated events"
                sub="Node-specific events will appear here as the agent reports activity."
              />
            )}
            {events.map((event) => (
              <Tr key={event.id}>
                <Td variant="muted">{timeAgo(event.createdAt)}</Td>
                <Td>{severityBadge(event.severity)}</Td>
                <Td>
                  <span className="badge badge-gray">{titleCase(event.type)}</span>
                </Td>
                <Td style={{ maxWidth: 520 }}>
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
