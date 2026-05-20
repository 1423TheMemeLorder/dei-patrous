"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "../components/Pagination";
import { Table, Td, Th, TableEmpty, Tr } from "../../components/Table";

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

export default function ActivityView({
  events,
  initialSearch = "",
}: {
  events: Event[];
  initialSearch?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [typeFilter, setTypeFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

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

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const errorCount = events.filter((e) => e.severity === "error").length;
  const warnCount = events.filter((e) => e.severity === "warn").length;

  return (
    <>
      <div className="app-content">
        <div className="page-hdr">
          <div>
            <div className="page-title">VPN activity</div>
            <div className="page-sub">
              Audit authentication, node heartbeats, tunnel sessions, and admin changes.
            </div>
          </div>
        </div>
        <div className="card">
          <div className="table-toolbar table-toolbar--inline">
            <div className="table-toolbar-main">
              <div className="table-controls">
                <input
                  className="input input-search"
                  placeholder="Search message, email, IP..."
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
                <div className="tbl-stats">
                  <span className="tbl-stat">
                    <span className="tbl-stat-val red">{errorCount}</span> err
                  </span>
                  <span className="tbl-stat">
                    <span className="tbl-stat-val yellow">{warnCount}</span> warn
                  </span>
                  <span className="tbl-stat">
                    <span className="tbl-stat-val">{events.length}</span> total
                  </span>
                </div>
              </div>
            </div>
            <div className="table-toolbar-footer">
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
                <Th>Time</Th>
                <Th>Type</Th>
                <Th>Severity</Th>
                <Th>Message</Th>
                <Th>Node</Th>
                <Th>Client</Th>
                <Th>Source IP</Th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 && <TableEmpty colSpan={8} title="No events match" />}
              {paged.map((ev, i) => (
                <Tr key={ev.id}>
                  <Td variant="num">{(page - 1) * pageSize + i + 1}</Td>
                  <Td variant="muted" title={fmtTime(ev.createdAt)}>
                    {timeAgo(ev.createdAt)}
                  </Td>
                  <Td>
                    <span className="badge badge-gray" style={{ textTransform: "capitalize" }}>
                      {ev.type}
                    </span>
                  </Td>
                  <Td>
                    {ev.severity === "error" && <span className="badge badge-red">Error</span>}
                    {ev.severity === "warn" && <span className="badge badge-yellow">Warn</span>}
                    {ev.severity === "info" && <span className="badge badge-blue">Info</span>}
                  </Td>
                  <Td style={{ maxWidth: 280 }}>
                    <span className="truncate" style={{ display: "block" }}>
                      {ev.message}
                    </span>
                  </Td>
                  <Td variant="muted">
                    {ev.nodeLabel ? (
                      <Link
                        href="/dashboard/vpn-nodes"
                        style={{ color: "var(--accent)", textDecoration: "none", fontSize: 12 }}
                      >
                        {ev.nodeLabel}
                      </Link>
                    ) : (
                      "-"
                    )}
                  </Td>
                  <Td variant="muted">
                    {ev.clientEmail ? <span style={{ fontSize: 12 }}>{ev.clientEmail}</span> : "-"}
                  </Td>
                  <Td variant="mono">{ev.sourceIp ?? "-"}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </>
  );
}
