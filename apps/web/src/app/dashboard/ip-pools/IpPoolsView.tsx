"use client";

import { useState } from "react";
import { FlagImg } from "../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../components/Table";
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
  const [pageSize, setPageSize] = useState(10);

  const regions = Array.from(new Set(pools.map((p) => p.region).filter(Boolean)));

  const filtered = pools.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q) || p.cidr.includes(q);
    const matchRegion = regionFilter === "all" || p.region === regionFilter;
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    return matchSearch && matchRegion && matchStatus;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const activePools = pools.filter((p) => p.status === "active").length;
  const exhaustedPools = pools.filter((p) => p.status === "exhausted").length;
  const totalIps = pools.reduce((s, p) => s + p.totalIps, 0);
  const assignedIps = pools.reduce((s, p) => s + p.assignedIps, 0);
  const utilPct = totalIps > 0 ? Math.round((assignedIps / totalIps) * 100) : 0;

  return (
    <>
      <div className="card">
        <div className="table-toolbar">
          <div className="table-toolbar-main">
            <div className="table-controls">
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
              <div className="tbl-stats">
                <span className="tbl-stat">
                  <span className="tbl-stat-val green">{activePools}</span> active
                </span>
                <span className="tbl-stat">
                  <span className="tbl-stat-val red">{exhaustedPools}</span> exh
                </span>
                <span className="tbl-stat">
                  <span className="tbl-stat-val">{utilPct}%</span> util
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
              <Th>Pool name</Th>
              <Th>CIDR</Th>
              <Th>Gateway</Th>
              <Th>Region</Th>
              <Th>Status</Th>
              <Th>Utilisation</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 && <TableEmpty colSpan={8} title="No pools found" />}
            {paged.map((p, i) => (
              <Tr key={p.id}>
                <Td variant="num">{(page - 1) * pageSize + i + 1}</Td>
                <Td variant="primary">{p.name}</Td>
                <Td variant="mono">{p.cidr}</Td>
                <Td variant="mono" style={{ color: "var(--text-3)" }}>
                  {p.gateway}
                </Td>
                <Td>
                  {p.region ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <FlagImg cc={p.countryCode} />
                      <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                        {p.region.toUpperCase()}
                      </span>
                    </span>
                  ) : (
                    <span className="tbl-td--muted">—</span>
                  )}
                </Td>
                <Td>
                  {p.status === "active" && <span className="badge badge-green">Active</span>}
                  {p.status === "reserved" && <span className="badge badge-blue">Reserved</span>}
                  {p.status === "exhausted" && <span className="badge badge-red">Exhausted</span>}
                </Td>
                <Td style={{ minWidth: 160 }}>
                  <UtilBar used={p.assignedIps} total={p.totalIps} />
                </Td>
                <Td variant="actions">
                  <TableActions>
                    <CopyActionButton value={p.cidr} label="Copy CIDR" />
                    {p.status === "reserved" && (
                      <MutationActionButton
                        action="activate"
                        url={`/api/admin/ip-pools/${p.id}`}
                        label="Activate"
                        variant="success"
                        confirm={`Activate pool ${p.name}? It will start being used for device assignments.`}
                      />
                    )}
                    {p.status === "active" && (
                      <MutationActionButton
                        action="reserve"
                        url={`/api/admin/ip-pools/${p.id}`}
                        label="Reserve"
                        variant="ghost"
                        confirm={`Reserve pool ${p.name}? It will stop accepting new assignments.`}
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
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
