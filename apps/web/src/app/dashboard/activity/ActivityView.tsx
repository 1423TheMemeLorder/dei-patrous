"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Pagination } from "../components/Pagination";
import { ActionLink, CopyActionButton, TableActions } from "../components/TableActions";

type ActivityEvent = {
  id: string;
  type: string;
  severity: string;
  message: string;
  nodeLabel: string | null;
  clientEmail: string | null;
  sourceIp: string | null;
  createdAt: string;
};

function typeBadge(type: string) {
  const map: Record<string, string> = {
    heartbeat: "blue", enrollment: "violet", connection: "green",
    disconnect: "gray", admin: "amber",
  };
  return map[type] ?? "gray";
}

function severityBadge(sev: string) {
  const map: Record<string, string> = { info: "blue", warn: "amber", error: "red" };
  return map[sev] ?? "gray";
}

function formatTs(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
}

function displayMessage(msg: string) {
  return msg.replace(/^\[seed\]\s*/, "");
}

export default function ActivityView({ events }: { events: ActivityEvent[] }) {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search") ?? "";
  const typeQuery = searchParams.get("type") ?? "";
  const severityQuery = searchParams.get("severity") ?? "";
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const errorCount = events.filter((e) => e.severity === "error").length;
  const warnCount = events.filter((e) => e.severity === "warn").length;
  const connectionCount = events.filter((e) => e.type === "connection").length;
  const controlPlaneCount = events.filter((e) => e.type === "admin" || e.type === "enrollment").length;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return events.filter((e) => {
      const matchSearch =
        !q ||
        displayMessage(e.message).toLowerCase().includes(q) ||
        (e.nodeLabel?.toLowerCase().includes(q) ?? false) ||
        (e.clientEmail?.toLowerCase().includes(q) ?? false) ||
        (e.sourceIp?.toLowerCase().includes(q) ?? false);
      const matchType = !typeFilter || e.type === typeFilter;
      const matchSev = !severityFilter || e.severity === severityFilter;
      return matchSearch && matchType && matchSev;
    });
  }, [events, search, typeFilter, severityFilter]);

  useEffect(() => { setSearch(searchQuery); }, [searchQuery]);
  useEffect(() => { setTypeFilter(typeQuery); }, [typeQuery]);
  useEffect(() => { setSeverityFilter(severityQuery); }, [severityQuery]);
  useEffect(() => { setPage(1); }, [search, typeFilter, severityFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
          </svg>
          <span>Infrastructure</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">Activity</span>
        </div>
        <div className="dash-topbar-actions">
          {errorCount > 0 && (
            <span className="dash-pill red">
              <span className="dash-pill-dot" />
              {errorCount} error{errorCount !== 1 ? "s" : ""}
            </span>
          )}
          {warnCount > 0 && (
            <span className="dash-pill amber">
              <span className="dash-pill-dot" />
              {warnCount} warn{warnCount !== 1 ? "s" : ""}
            </span>
          )}
          <span className="dash-pill">
            {events.length} events
          </span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-card">
          <div className="tbl-insights">
            <div className="tbl-insight">
              <span className="tbl-insight-label">Node alerts</span>
              <span className="tbl-insight-value">{errorCount + warnCount}</span>
              <span className="tbl-insight-note">errors and warning signals needing review</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Tunnel events</span>
              <span className="tbl-insight-value">{connectionCount}</span>
              <span className="tbl-insight-note">recent client connection activity</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Control plane actions</span>
              <span className="tbl-insight-value">{controlPlaneCount}</span>
              <span className="tbl-insight-note">enrollment and admin changes</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Rows per page</span>
              <span className="tbl-insight-value">10</span>
              <span className="tbl-insight-note">kept tight for faster incident scanning</span>
            </div>
          </div>
          <div className="tbl-toolbar">
            <div className="tbl-search-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                className="tbl-search"
                placeholder="Search message, node, client, IP…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="tbl-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">All types</option>
              <option value="heartbeat">Heartbeat</option>
              <option value="enrollment">Enrollment</option>
              <option value="connection">Connection</option>
              <option value="disconnect">Disconnect</option>
              <option value="admin">Admin</option>
            </select>
            <select className="tbl-select" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="">All severities</option>
              <option value="info">Info</option>
              <option value="warn">Warn</option>
              <option value="error">Error</option>
            </select>
            <span className="tbl-count">{filtered.length} of {events.length}</span>
          </div>

          <div className="dash-table-wrap">
            {filtered.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                  </svg>
                </div>
                <strong>No events match your filters</strong>
                <p>Try adjusting the search or filter options.</p>
              </div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th className="tbl-num">#</th>
                    <th>Time</th>
                    <th>Type</th>
                    <th className="col-md">Severity</th>
                    <th>Message</th>
                    <th className="col-lg">Node</th>
                    <th className="col-lg">Client</th>
                    <th className="col-xl">Source IP</th>
                    <th className="tbl-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((e, i) => (
                    <tr key={e.id}>
                      <td className="tbl-num">{(page - 1) * pageSize + i + 1}</td>
                      <td><span className="d-ago">{formatTs(e.createdAt)}</span></td>
                      <td><span className={`d-badge ${typeBadge(e.type)}`}>{e.type}</span></td>
                      <td className="col-md"><span className={`d-badge ${severityBadge(e.severity)}`}>{e.severity}</span></td>
                      <td><span className="d-msg">{displayMessage(e.message)}</span></td>
                      <td className="col-lg">{e.nodeLabel ? <span className="d-ip">{e.nodeLabel}</span> : <span className="d-subtle-dash">—</span>}</td>
                      <td className="col-lg">{e.clientEmail ? <span className="d-muted-text">{e.clientEmail}</span> : <span className="d-subtle-dash">—</span>}</td>
                      <td className="col-xl">{e.sourceIp ? <span className="d-ip">{e.sourceIp}</span> : <span className="d-subtle-dash">—</span>}</td>
                      <td className="tbl-actions-col">
                        {e.nodeLabel || e.clientEmail || e.sourceIp ? (
                          <TableActions>
                            {e.nodeLabel && (
                              <ActionLink href={`/dashboard/vpn-nodes?search=${encodeURIComponent(e.nodeLabel)}`} label="Node" />
                            )}
                            {e.clientEmail && (
                              <ActionLink href={`/dashboard/clients?search=${encodeURIComponent(e.clientEmail)}`} label="Client" />
                            )}
                            {e.sourceIp && <CopyActionButton value={e.sourceIp} label="IP" />}
                          </TableActions>
                        ) : (
                          <span className="d-subtle-dash">—</span>
                        )}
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
    </>
  );
}
