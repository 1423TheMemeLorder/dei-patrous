"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Pagination } from "../components/Pagination";
import { ActionLink, MutationActionButton, TableActions } from "../components/TableActions";

type Client = {
  accessEndsAt: string | null;
  id: string;
  lastInvoiceBtcpayId: string | null;
  lastPaidAt: string | null;
  name: string;
  email: string;
  plan: string;
  status: string;
  region: string;
  devices: number;
  joinedAt: string;
};

const CITY_CC: Record<string, string> = {
  Frankfurt: "DE", "New York": "US", London: "GB", Tokyo: "JP",
  Sydney: "AU", Paris: "FR", Toronto: "CA", Singapore: "SG",
  Amsterdam: "NL", Chicago: "US", "Los Angeles": "US", Berlin: "DE",
  Madrid: "ES", Rome: "IT", Seoul: "KR", Mumbai: "IN",
};

function flagEmoji(cc: string) {
  return [...cc.toUpperCase()]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join("");
}

function regionFlag(region: string) {
  const cc = CITY_CC[region];
  return cc ? flagEmoji(cc) : null;
}

function planBadge(plan: string) {
  const map: Record<string, string> = { enterprise: "violet", pro: "blue", free: "gray" };
  return map[plan] ?? "gray";
}

function statusBadge(status: string) {
  const map: Record<string, string> = { active: "green", suspended: "red", pending: "amber" };
  return map[status] ?? "gray";
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatOptionalDate(iso: string | null) {
  return iso ? formatDate(iso) : "—";
}

export default function ClientsView({ clients }: { clients: Client[] }) {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search") ?? "";
  const planQuery = searchParams.get("plan") ?? "";
  const statusQuery = searchParams.get("status") ?? "";
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const activeCount = clients.filter((c) => c.status === "active").length;
  const paidCount = clients.filter((c) => c.plan !== "free").length;
  const suspendedCount = clients.filter((c) => c.status === "suspended").length;
  const totalDevices = clients.reduce((sum, c) => sum + c.devices, 0);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return clients.filter((c) => {
      const matchSearch = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.region.toLowerCase().includes(q);
      const matchPlan = !planFilter || c.plan === planFilter;
      const matchStatus = !statusFilter || c.status === statusFilter;
      return matchSearch && matchPlan && matchStatus;
    });
  }, [clients, search, planFilter, statusFilter]);

  useEffect(() => { setSearch(searchQuery); }, [searchQuery]);
  useEffect(() => { setPlanFilter(planQuery); }, [planQuery]);
  useEffect(() => { setStatusFilter(statusQuery); }, [statusQuery]);
  useEffect(() => { setPage(1); }, [search, planFilter, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Control plane</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">Clients</span>
        </div>
        <div className="dash-topbar-actions">
          <span className="dash-pill green">
            <span className="dash-pill-dot" />
            {activeCount} active
          </span>
          <span className="dash-pill">
            {clients.length} total
          </span>
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-card">
          <div className="tbl-insights">
            <div className="tbl-insight">
              <span className="tbl-insight-label">Paying customers</span>
              <span className="tbl-insight-value">{paidCount}</span>
              <span className="tbl-insight-note">pro and enterprise accounts</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Suspended accounts</span>
              <span className="tbl-insight-value">{suspendedCount}</span>
              <span className="tbl-insight-note">needs billing or abuse review</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Attached devices</span>
              <span className="tbl-insight-value">{totalDevices}</span>
              <span className="tbl-insight-note">configured client devices across accounts</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Rows per page</span>
              <span className="tbl-insight-value">10</span>
              <span className="tbl-insight-note">cleaner review for support and fraud ops</span>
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
                placeholder="Search name, email, region…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="tbl-select" value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}>
              <option value="">All plans</option>
              <option value="enterprise">Enterprise</option>
              <option value="pro">Pro</option>
              <option value="free">Free</option>
            </select>
            <select className="tbl-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="pending">Pending</option>
            </select>
            <span className="tbl-count">{filtered.length} of {clients.length}</span>
          </div>

          <div className="dash-table-wrap">
            {filtered.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                  </svg>
                </div>
                <strong>No clients match your filters</strong>
                <p>Try adjusting the search or filter options.</p>
              </div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th className="tbl-num">#</th>
                    <th>Client</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th className="col-md">Region</th>
                    <th className="col-lg">Devices</th>
                    <th className="col-md">Access</th>
                    <th className="tbl-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((c, i) => {
                    const flag = regionFlag(c.region);
                    return (
                      <tr key={c.id}>
                        <td className="tbl-num">{(page - 1) * pageSize + i + 1}</td>
                        <td>
                          <div className="d-cell-region">
                            <div className="d-client-avatar">{c.name[0]}</div>
                            <div>
                              <div className="d-city">{c.name}</div>
                              <div className="d-country">{c.email}</div>
                            </div>
                          </div>
                        </td>
                        <td><span className={`d-badge ${planBadge(c.plan)}`}>{c.plan}</span></td>
                        <td><span className={`d-badge ${statusBadge(c.status)}`}>{c.status}</span></td>
                        <td className="col-md">
                          <div className="d-cell-region" style={{ gap: "6px" }}>
                            {flag && <span style={{ fontSize: "1.1rem", lineHeight: 1 }}>{flag}</span>}
                            <span className="d-muted-text">{c.region}</span>
                          </div>
                        </td>
                        <td className="col-lg">{c.devices}</td>
                        <td className="col-md">
                          <div>
                            <div className="d-ago">{formatOptionalDate(c.accessEndsAt)}</div>
                            <div className="d-country">paid {formatOptionalDate(c.lastPaidAt)}</div>
                          </div>
                        </td>
                        <td className="tbl-actions-col">
                          <TableActions>
                            <ActionLink href={`/dashboard/clients/${c.id}`} label="View" />
                            <ActionLink href={`/dashboard/clients/${c.id}#traffic`} label="Traffic" />
                            <ActionLink href={`/dashboard/billing?search=${encodeURIComponent(c.email)}`} label="Txns" />
                            <MutationActionButton
                              body={{ action: "send-reset-email" }}
                              busyLabel="Sending…"
                              endpoint={`/api/admin/clients/${c.id}`}
                              label="Reset email"
                              showResponseMessage
                            />
                            <MutationActionButton
                              body={{ action: c.status === "active" ? "suspend" : "reactivate" }}
                              busyLabel="Saving…"
                              endpoint={`/api/admin/clients/${c.id}`}
                              label={c.status === "active" ? "Suspend" : "Activate"}
                            />
                          </TableActions>
                        </td>
                      </tr>
                    );
                  })}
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
