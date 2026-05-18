"use client";

import { useState } from "react";
import { Pagination } from "../components/Pagination";
import { ActionLink, MutationActionButton, TableActions } from "../components/TableActions";
import { FlagImg } from "../../components/FlagImg";
import { Table, Td, Th, TableEmpty, Tr } from "../../components/Table";

type Client = {
  id: string;
  name: string;
  email: string;
  plan: string;
  status: string;
  region: string;
  devices: number;
  accessEndsAt: string | null;
  lastPaidAt: string | null;
};

const REGION_CC: Record<string, string> = {
  "frankfurt": "de", "london": "gb", "new york": "us", "toronto": "ca",
  "singapore": "sg", "sydney": "au", "paris": "fr", "tokyo": "jp",
  "amsterdam": "nl", "berlin": "de", "chicago": "us", "dallas": "us",
  "los angeles": "us", "miami": "us", "montreal": "ca", "seattle": "us",
  "stockholm": "se", "zurich": "ch", "dubai": "ae", "hong kong": "hk",
  "mumbai": "in", "seoul": "kr", "taipei": "tw", "warsaw": "pl",
  "madrid": "es", "rome": "it", "milan": "it", "brussels": "be",
  "vienna": "at", "prague": "cz", "budapest": "hu", "oslo": "no",
  "copenhagen": "dk", "helsinki": "fi", "lisbon": "pt", "athens": "gr",
};

function regionCC(region: string): string {
  return REGION_CC[region.toLowerCase()] ?? "";
}

function planBadge(plan: string) {
  if (plan === "enterprise") return <span className="badge badge-purple">Enterprise</span>;
  if (plan === "pro") return <span className="badge badge-accent">Pro</span>;
  return <span className="badge badge-gray">Free</span>;
}

function statusBadge(status: string) {
  return status === "active" ? (
    <span className="badge badge-green">Active</span>
  ) : (
    <span className="badge badge-red">Suspended</span>
  );
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function ClientsView({ clients }: { clients: Client[] }) {
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
    const matchPlan = planFilter === "all" || c.plan === planFilter;
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    return matchSearch && matchPlan && matchStatus;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const activeCount = clients.filter((c) => c.status === "active").length;

  return (
    <>
      <div className="app-content">
        <div className="card">
          <div className="card-hdr">
            <div className="filters-bar" style={{ margin: 0, flex: 1 }}>
              <input
                className="input input-search"
                placeholder="Search name or email…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <select
                className="select"
                value={planFilter}
                onChange={(e) => {
                  setPlanFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All plans</option>
                <option value="free">Free</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>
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
                <option value="suspended">Suspended</option>
              </select>
              <div className="tbl-stats">
                <span className="tbl-stat"><span className="tbl-stat-val green">{activeCount}</span> active</span>
                <span className="tbl-stat"><span className="tbl-stat-val red">{clients.length - activeCount}</span> susp</span>
                <span className="tbl-stat"><span className="tbl-stat-val">{clients.length}</span> total</span>
              </div>
            </div>
            <Pagination page={page} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
          </div>
          <Table>
            <thead>
              <tr>
                <Th width={40}>#</Th>
                <Th>Client</Th>
                <Th>Plan</Th>
                <Th>Status</Th>
                <Th>Region</Th>
                <Th>Devices</Th>
                <Th>Access expires</Th>
                <Th>Last paid</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 && (
                <TableEmpty colSpan={9} title="No clients found" sub="Try adjusting your filters" />
              )}
              {paged.map((c, i) => (
                <Tr key={c.id}>
                  <Td variant="num">{(page - 1) * pageSize + i + 1}</Td>
                  <Td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div className="avatar">{initials(c.name)}</div>
                      <div>
                        <div className="tbl-td--primary">{c.name}</div>
                        <div style={{ fontSize: 12, color: "var(--text-3)" }}>{c.email}</div>
                      </div>
                    </div>
                  </Td>
                  <Td>{planBadge(c.plan)}</Td>
                  <Td>{statusBadge(c.status)}</Td>
                  <Td>
                    {c.region ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }} title={c.region}>
                        <FlagImg cc={regionCC(c.region)} />
                        <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                          {c.region.toUpperCase()}
                        </span>
                      </span>
                    ) : (
                      <span className="tbl-td--muted">—</span>
                    )}
                  </Td>
                  <Td variant="mono">{c.devices}</Td>
                  <Td variant="muted">{formatDate(c.accessEndsAt)}</Td>
                  <Td variant="muted">{formatDate(c.lastPaidAt)}</Td>
                  <Td variant="actions">
                    <TableActions>
                        <ActionLink
                          href={`/dashboard/clients/${c.id}`}
                          label="View"
                          icon={
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              role="img"
                              aria-label="View client"
                            >
                              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                              <path
                                fillRule="evenodd"
                                d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          }
                        />
                        <MutationActionButton
                          action="send-reset-email"
                          url={`/api/admin/clients/${c.id}`}
                          label="Reset"
                          variant="ghost"
                          confirm={`Send a password reset email to ${c.name}?`}
                        />
                        {c.status === "active" ? (
                          <MutationActionButton
                            action="suspend"
                            url={`/api/admin/clients/${c.id}`}
                            label="Suspend"
                            variant="danger"
                            confirm={`Suspend ${c.name}?`}
                          />
                        ) : (
                          <MutationActionButton
                            action="reactivate"
                            url={`/api/admin/clients/${c.id}`}
                            label="Reactivate"
                            variant="success"
                            confirm={`Reactivate ${c.name}? They will regain access.`}
                          />
                        )}
                      </TableActions>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </>
  );
}
