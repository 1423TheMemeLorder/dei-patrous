"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "../components/Pagination";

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

const PAGE_SIZE = 15;

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function ActivityView({ events }: { events: Event[] }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = events.filter((ev) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      ev.message.toLowerCase().includes(q) ||
      (ev.clientEmail?.toLowerCase().includes(q) ?? false) ||
      (ev.nodeLabel?.toLowerCase().includes(q) ?? false) ||
      (ev.sourceIp?.includes(q) ?? false);
    const matchType = typeFilter === "all" || ev.type === typeFilter;
    const matchSev = severityFilter === "all" || ev.severity === severityFilter;
    return matchSearch && matchType && matchSev;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const errorCount = events.filter((e) => e.severity === "error").length;
  const warnCount = events.filter((e) => e.severity === "warn").length;

  return (
    <>
      <div className="topbar">
        <nav className="topbar-crumb">
          <Link href="/dashboard" style={{ color: "var(--text-3)", textDecoration: "none" }}>
            Dashboard
          </Link>
          <span style={{ color: "var(--text-4)", margin: "0 4px" }}>/</span>
          <span className="topbar-current">Activity</span>
        </nav>
        <div className="topbar-spacer" />
        {errorCount > 0 && <span className="badge badge-red">{errorCount} errors</span>}
        {warnCount > 0 && <span className="badge badge-yellow">{warnCount} warnings</span>}
        <span className="badge badge-gray">{events.length} events</span>
      </div>

      <div className="app-content">
        <div className="page-hdr">
          <div>
            <div className="page-title">Activity log</div>
            <div className="page-sub">Control plane events — connections, auth, admin actions</div>
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="filters-bar" style={{ margin: 0, flex: 1 }}>
              <input
                className="input input-search"
                placeholder="Search message, email, IP…"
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
                <option value="all">All types</option>
                <option value="auth">Auth</option>
                <option value="connection">Connection</option>
                <option value="disconnect">Disconnect</option>
                <option value="admin">Admin</option>
              </select>
              <select
                className="select"
                value={severityFilter}
                onChange={(e) => {
                  setSeverityFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All severities</option>
                <option value="info">Info</option>
                <option value="warn">Warning</option>
                <option value="error">Error</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="th-num">#</th>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Severity</th>
                  <th>Message</th>
                  <th>Node</th>
                  <th>Client</th>
                  <th>Source IP</th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <div className="empty-state">
                        <div className="empty-title">No events match</div>
                      </div>
                    </td>
                  </tr>
                )}
                {paged.map((ev, i) => (
                  <tr key={ev.id}>
                    <td className="td-num">{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td className="td-muted" title={fmtTime(ev.createdAt)}>
                      {timeAgo(ev.createdAt)}
                    </td>
                    <td>
                      <span className="badge badge-gray" style={{ textTransform: "capitalize" }}>
                        {ev.type}
                      </span>
                    </td>
                    <td>
                      {ev.severity === "error" && <span className="badge badge-red">Error</span>}
                      {ev.severity === "warn" && <span className="badge badge-yellow">Warn</span>}
                      {ev.severity === "info" && <span className="badge badge-blue">Info</span>}
                    </td>
                    <td style={{ maxWidth: 280, color: "var(--text-2)" }}>
                      <span className="truncate" style={{ display: "block" }}>
                        {ev.message}
                      </span>
                    </td>
                    <td className="td-muted">
                      {ev.nodeLabel ? (
                        <Link
                          href="/dashboard/vpn-nodes"
                          style={{ color: "var(--accent)", textDecoration: "none", fontSize: 12 }}
                        >
                          {ev.nodeLabel}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="td-muted">
                      {ev.clientEmail ? (
                        <span style={{ fontSize: 12 }}>{ev.clientEmail}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="td-mono" style={{ fontSize: 12 }}>
                      {ev.sourceIp ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />
        </div>
      </div>
    </>
  );
}
