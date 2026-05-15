"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "../components/Pagination";
import { ActionLink, MutationActionButton, TableActions } from "../components/TableActions";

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

const PAGE_SIZE = 12;

function flagEmoji(cc: string) {
  if (!cc || cc.length !== 2) return "🌐";
  return cc
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e0 + c.charCodeAt(0) - 65))
    .join("");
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

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
    const matchPlan = planFilter === "all" || c.plan === planFilter;
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    return matchSearch && matchPlan && matchStatus;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeCount = clients.filter((c) => c.status === "active").length;

  return (
    <>
      {/* Top bar */}
      <div className="topbar">
        <nav className="topbar-crumb">
          <Link href="/dashboard" className="topbar-crumb">
            Dashboard
          </Link>
          <span className="sep">/</span>
          <span className="topbar-current">Clients</span>
        </nav>
        <div className="topbar-spacer" />
        <span className="badge badge-green">{activeCount} active</span>
        <span className="badge badge-gray">{clients.length} total</span>
      </div>

      <div className="app-content">
        <div className="page-hdr">
          <div>
            <div className="page-title">Clients</div>
            <div className="page-sub">Manage VPN subscribers, plans, and access</div>
          </div>
        </div>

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
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="th-num">#</th>
                  <th>Client</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Region</th>
                  <th>Devices</th>
                  <th>Access expires</th>
                  <th>Last paid</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={9}>
                      <div className="empty-state">
                        <div className="empty-title">No clients found</div>
                        <div className="empty-sub">Try adjusting your filters</div>
                      </div>
                    </td>
                  </tr>
                )}
                {paged.map((c, i) => (
                  <tr key={c.id}>
                    <td className="td-num">{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="avatar">{initials(c.name)}</div>
                        <div>
                          <div className="td-primary">{c.name}</div>
                          <div style={{ fontSize: 12, color: "var(--text-3)" }}>{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{planBadge(c.plan)}</td>
                    <td>{statusBadge(c.status)}</td>
                    <td>
                      {c.region ? (
                        <span title={c.region}>
                          {flagEmoji(c.region)}{" "}
                          <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                            {c.region.toUpperCase()}
                          </span>
                        </span>
                      ) : (
                        <span className="td-muted">—</span>
                      )}
                    </td>
                    <td className="td-mono">{c.devices}</td>
                    <td className="td-muted">{formatDate(c.accessEndsAt)}</td>
                    <td className="td-muted">{formatDate(c.lastPaidAt)}</td>
                    <td className="td-actions">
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
