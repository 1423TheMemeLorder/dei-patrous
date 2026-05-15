"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "../components/Pagination";
import { CopyActionButton, MutationActionButton, TableActions } from "../components/TableActions";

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

const PAGE_SIZE = 12;

function flagEmoji(cc: string) {
  if (!cc || cc.length !== 2) return "🌐";
  return cc
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e0 + c.charCodeAt(0) - 65))
    .join("");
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

export default function IpPoolsView({ pools }: { pools: Pool[] }) {
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const regions = Array.from(new Set(pools.map((p) => p.region).filter(Boolean)));

  const filtered = pools.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q) || p.cidr.includes(q);
    const matchRegion = regionFilter === "all" || p.region === regionFilter;
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    return matchSearch && matchRegion && matchStatus;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const activePools = pools.filter((p) => p.status === "active").length;
  const exhaustedPools = pools.filter((p) => p.status === "exhausted").length;
  const totalIps = pools.reduce((s, p) => s + p.totalIps, 0);
  const assignedIps = pools.reduce((s, p) => s + p.assignedIps, 0);
  const utilPct = totalIps > 0 ? Math.round((assignedIps / totalIps) * 100) : 0;

  return (
    <>
      <div className="topbar">
        <nav className="topbar-crumb">
          <Link href="/dashboard" style={{ color: "var(--text-3)", textDecoration: "none" }}>
            Dashboard
          </Link>
          <span style={{ color: "var(--text-4)", margin: "0 4px" }}>/</span>
          <span className="topbar-current">IP Pools</span>
        </nav>
        <div className="topbar-spacer" />
        <span className="badge badge-green">{activePools} active</span>
        {exhaustedPools > 0 && <span className="badge badge-red">{exhaustedPools} exhausted</span>}
        <span className="badge badge-gray">{utilPct}% utilised</span>
      </div>

      <div className="app-content">
        <div className="page-hdr">
          <div>
            <div className="page-title">IP Pools</div>
            <div className="page-sub">IPv4 address allocation pools for VPN devices</div>
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="filters-bar" style={{ margin: 0, flex: 1 }}>
              <input
                className="input input-search"
                placeholder="Search name or CIDR…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              {regions.length > 0 && (
                <select
                  className="select"
                  value={regionFilter}
                  onChange={(e) => {
                    setRegionFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All regions</option>
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}
              <select
                className="select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="reserved">Reserved</option>
                <option value="exhausted">Exhausted</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="th-num">#</th>
                  <th>Pool name</th>
                  <th>CIDR</th>
                  <th>Gateway</th>
                  <th>Region</th>
                  <th>Status</th>
                  <th>Utilisation</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <div className="empty-state">
                        <div className="empty-title">No pools found</div>
                      </div>
                    </td>
                  </tr>
                )}
                {paged.map((p, i) => (
                  <tr key={p.id}>
                    <td className="td-num">{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td className="td-primary">{p.name}</td>
                    <td className="td-mono">{p.cidr}</td>
                    <td className="td-mono" style={{ color: "var(--text-3)" }}>
                      {p.gateway}
                    </td>
                    <td>
                      {p.region ? (
                        <span>
                          {flagEmoji(p.countryCode)}{" "}
                          <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                            {p.region.toUpperCase()}
                          </span>
                        </span>
                      ) : (
                        <span className="td-muted">—</span>
                      )}
                    </td>
                    <td>
                      {p.status === "active" && <span className="badge badge-green">Active</span>}
                      {p.status === "reserved" && (
                        <span className="badge badge-blue">Reserved</span>
                      )}
                      {p.status === "exhausted" && (
                        <span className="badge badge-red">Exhausted</span>
                      )}
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <UtilBar used={p.assignedIps} total={p.totalIps} />
                    </td>
                    <td className="td-actions">
                      <TableActions>
                        <CopyActionButton value={p.cidr} label="Copy CIDR" />
                        {p.status === "reserved" && (
                          <MutationActionButton
                            action="activate"
                            url={`/api/admin/ip-pools/${p.id}`}
                            label="Activate"
                            variant="success"
                          />
                        )}
                        {p.status === "active" && (
                          <MutationActionButton
                            action="reserve"
                            url={`/api/admin/ip-pools/${p.id}`}
                            label="Reserve"
                            variant="ghost"
                          />
                        )}
                        {p.status !== "exhausted" && (
                          <MutationActionButton
                            action="exhaust"
                            url={`/api/admin/ip-pools/${p.id}`}
                            label="Exhaust"
                            variant="danger"
                            confirm={`Mark ${p.name} as exhausted?`}
                          />
                        )}
                      </TableActions>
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
