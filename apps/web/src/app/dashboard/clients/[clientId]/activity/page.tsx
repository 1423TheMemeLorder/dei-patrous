import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { apiFetchJson } from "../../../../_lib/auth";
import { Table, TableEmpty, Td, Th, Tr } from "../../../../components/Table";
import { ActivityFilters } from "./ActivityFilters";

export const metadata: Metadata = { title: "Client Activity" };

type ActivityResponse = {
  client: { email: string; id: string; name: string };
  events: Array<{
    clientEmail: string | null;
    createdAt: string;
    id: string;
    message: string;
    nodeLabel: string | null;
    severity: string;
    sourceIp: string | null;
    type: string;
  }>;
};

function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric",
  });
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

function typeBadge(type: string) {
  if (type === "connection") return <span className="badge badge-green">Connection</span>;
  if (type === "disconnect") return <span className="badge badge-gray">Disconnect</span>;
  if (type === "auth") return <span className="badge badge-accent">Auth</span>;
  return <span className="badge badge-gray">Admin</span>;
}

export default async function ClientActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { clientId } = await params;
  const sp = await searchParams;

  const typeFilter = (sp.type as string | undefined) ?? "all";
  const severityFilter = (sp.severity as string | undefined) ?? "all";
  const searchFilter = ((sp.q as string | undefined) ?? "").toLowerCase().trim();
  const page = Math.max(1, Number(sp.page ?? 1));
  const pageSize = [15, 25, 50, 100].includes(Number(sp.size)) ? Number(sp.size) : 25;

  const data = await apiFetchJson<ActivityResponse | null>(`/clients/${clientId}/activity`, null);

  if (!data) notFound();

  const { client, events } = data;

  // ── Counts (always over full dataset) ──────────────────────────────────────
  const counts = {
    admin: events.filter((e) => e.type === "admin").length,
    connection: events.filter((e) => e.type === "connection").length,
    disconnect: events.filter((e) => e.type === "disconnect").length,
    error: events.filter((e) => e.severity === "error").length,
    warn: events.filter((e) => e.severity === "warn").length,
  };

  // ── Filtering ──────────────────────────────────────────────────────────────
  const filtered = events.filter((e) => {
    if (typeFilter !== "all" && e.type !== typeFilter) return false;
    if (severityFilter !== "all" && e.severity !== severityFilter) return false;
    if (
      searchFilter &&
      !e.message.toLowerCase().includes(searchFilter) &&
      !(e.nodeLabel ?? "").toLowerCase().includes(searchFilter) &&
      !(e.sourceIp ?? "").toLowerCase().includes(searchFilter)
    )
      return false;
    return true;
  });

  // ── Pagination ─────────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageEvents = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="app-content client-page">
      <nav className="client-nav">
        <Link href="/dashboard/clients" className="client-nav-back">
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          All Clients
        </Link>
        <span className="client-nav-sep">/</span>
        <Link href={`/dashboard/clients/${clientId}`} className="client-nav-back">
          {client.name}
        </Link>
        <span className="client-nav-sep">/</span>
        <span className="client-nav-current">Activity</span>
      </nav>

      <div className="page-hdr">
        <div>
          <div className="page-title">Activity log</div>
          <div className="page-sub">All audit and connection events for {client.email}</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total events</div>
          <div className="stat-value">{events.length}</div>
          <div className="stat-sub">Full history</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Connections</div>
          <div className="stat-value">{counts.connection}</div>
          <div className="stat-sub">{counts.disconnect} disconnects</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Admin events</div>
          <div className="stat-value">{counts.admin}</div>
          <div className="stat-sub">Operator and system actions</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Warnings / Errors</div>
          <div className="stat-value">{counts.warn + counts.error}</div>
          <div className="stat-sub">
            {counts.error} errors · {counts.warn} warnings
          </div>
        </div>
      </div>

      <section className="card">
        <Suspense>
          <ActivityFilters
            total={events.length}
            filtered={filtered.length}
            page={safePage}
            pageSize={pageSize}
            totalPages={totalPages}
            typeFilter={typeFilter}
            severityFilter={severityFilter}
            searchFilter={searchFilter}
          />
        </Suspense>

        <Table>
          <thead>
            <tr>
              <Th>Type</Th>
              <Th>Event</Th>
              <Th>Severity</Th>
              <Th>Node</Th>
              <Th>Source IP</Th>
              <Th>Time</Th>
            </tr>
          </thead>
          <tbody>
            {pageEvents.length === 0 ? (
              <TableEmpty
                colSpan={6}
                title="No matching events"
                sub="Try adjusting your filters or search term."
              />
            ) : (
              pageEvents.map((event) => (
                <Tr key={event.id}>
                  <Td>{typeBadge(event.type)}</Td>
                  <Td>
                    <div className="client-table-primary">{event.message}</div>
                  </Td>
                  <Td>{severityBadge(event.severity)}</Td>
                  <Td variant="muted">{event.nodeLabel ?? "—"}</Td>
                  <Td variant="mono">{event.sourceIp ?? "—"}</Td>
                  <Td variant="muted">{formatDateTime(event.createdAt)}</Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>

        {totalPages > 1 && (
          <div className="act-table-footer">
            <Suspense>
              <ActivityFilters
                total={events.length}
                filtered={filtered.length}
                page={safePage}
                pageSize={pageSize}
                totalPages={totalPages}
                typeFilter={typeFilter}
                severityFilter={severityFilter}
                searchFilter={searchFilter}
              />
            </Suspense>
          </div>
        )}
      </section>
    </div>
  );
}
