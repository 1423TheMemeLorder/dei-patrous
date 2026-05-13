"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Pagination } from "../components/Pagination";
import { ActionLink, CopyActionButton, MutationActionButton, TableActions } from "../components/TableActions";

type IpPool = {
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

function flagEmoji(cc: string) {
  return [...cc.toUpperCase()]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join("");
}

function statusBadge(status: string) {
  const map: Record<string, string> = { active: "green", reserved: "amber", exhausted: "red" };
  return map[status] ?? "gray";
}

function IpBar({ assigned, total }: { assigned: number; total: number }) {
  const pct = total > 0 ? Math.round((assigned / total) * 100) : 0;
  const color = pct < 50 ? "var(--d-green)" : pct < 90 ? "var(--d-amber)" : "var(--d-red)";
  return (
    <div className="d-cap">
      <div className="d-track">
        <div className="d-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="d-cap-label">{assigned}/{total}</span>
    </div>
  );
}

export default function IpPoolsView({ pools }: { pools: IpPool[] }) {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search") ?? "";
  const statusQuery = searchParams.get("status") ?? "";
  const regionQuery = searchParams.get("region") ?? "";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const regions = useMemo(() => [...new Set(pools.map((p) => p.region))].sort(), [pools]);
  const totalAssigned = pools.reduce((s, p) => s + p.assignedIps, 0);
  const totalIps = pools.reduce((s, p) => s + p.totalIps, 0);
  const utilPct = totalIps > 0 ? Math.round((totalAssigned / totalIps) * 100) : 0;
  const exhaustedCount = pools.filter((p) => p.status === "exhausted").length;
  const freeIps = totalIps - totalAssigned;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return pools.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.cidr.toLowerCase().includes(q) ||
        p.gateway.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q);
      const matchStatus = !statusFilter || p.status === statusFilter;
      const matchRegion = !regionFilter || p.region === regionFilter;
      return matchSearch && matchStatus && matchRegion;
    });
  }, [pools, search, statusFilter, regionFilter]);

  useEffect(() => { setSearch(searchQuery); }, [searchQuery]);
  useEffect(() => { setStatusFilter(statusQuery); }, [statusQuery]);
  useEffect(() => { setRegionFilter(regionQuery); }, [regionQuery]);
  useEffect(() => { setPage(1); }, [search, statusFilter, regionFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
          </svg>
          <span>Infrastructure</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">IP Pools</span>
        </div>
        <div className="dash-topbar-actions">
          <span className={`dash-pill ${utilPct < 80 ? "green" : "amber"}`}>
            <span className="dash-pill-dot" />
            {utilPct}% utilised
          </span>
          <span className="dash-pill">
            {totalAssigned}/{totalIps} IPs
          </span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-card">
          <div className="tbl-insights">
            <div className="tbl-insight">
              <span className="tbl-insight-label">Free addresses</span>
              <span className="tbl-insight-value">{freeIps}</span>
              <span className="tbl-insight-note">capacity available for new tunnel assignments</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Exhausted pools</span>
              <span className="tbl-insight-value">{exhaustedCount}</span>
              <span className="tbl-insight-note">regions that need fresh subnets next</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Regions covered</span>
              <span className="tbl-insight-value">{regions.length}</span>
              <span className="tbl-insight-note">distinct exit pool regions online</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Rows per page</span>
              <span className="tbl-insight-value">10</span>
              <span className="tbl-insight-note">better for fast address capacity review</span>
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
                placeholder="Search name, CIDR, gateway…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="tbl-select" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
              <option value="">All regions</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select className="tbl-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="reserved">Reserved</option>
              <option value="exhausted">Exhausted</option>
            </select>
            <span className="tbl-count">{filtered.length} of {pools.length}</span>
          </div>

          <div className="dash-table-wrap">
            {filtered.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
                  </svg>
                </div>
                <strong>No pools match your filters</strong>
                <p>Try adjusting the search or filter options.</p>
              </div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th className="tbl-num">#</th>
                    <th>Pool</th>
                    <th>CIDR</th>
                    <th className="col-md">Gateway</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Utilisation</th>
                    <th className="tbl-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((p, i) => (
                    <tr key={p.id}>
                      <td className="tbl-num">{(page - 1) * pageSize + i + 1}</td>
                      <td><span className="d-city">{p.name}</span></td>
                      <td><span className="d-ip">{p.cidr}</span></td>
                      <td className="col-md"><span className="d-ip">{p.gateway}</span></td>
                      <td>
                        <div className="d-cell-region" style={{ gap: "7px" }}>
                          <span style={{ fontSize: "1.2rem", lineHeight: 1 }}>{flagEmoji(p.countryCode)}</span>
                          <span className="d-muted-text">{p.region}</span>
                        </div>
                      </td>
                      <td><span className={`d-badge ${statusBadge(p.status)}`}>{p.status}</span></td>
                      <td><IpBar assigned={p.assignedIps} total={p.totalIps} /></td>
                      <td className="tbl-actions-col">
                        <TableActions>
                          <MutationActionButton
                            body={{ action: p.status === "active" ? "reserve" : "activate" }}
                            busyLabel="Saving…"
                            endpoint={`/api/admin/ip-pools/${p.id}`}
                            label={p.status === "active" ? "Reserve" : "Activate"}
                          />
                          <ActionLink href={`/dashboard/vpn-nodes?search=${encodeURIComponent(p.region)}`} label="Nodes" />
                          <CopyActionButton value={p.cidr} label="CIDR" />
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
    </>
  );
}
