"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Pagination } from "../components/Pagination";
import { ActionExternalLink, ActionLink, CopyActionButton, MutationActionButton, TableActions } from "../components/TableActions";

type Invoice = {
  id: string;
  btcpayId: string;
  clientEmail: string;
  amountSats: number;
  amountUsd: number;
  currency: string;
  plan: string;
  status: string;
  confirmations: number;
  settledAt: string | null;
  expiresAt: string;
  createdAt: string;
};

function statusBadge(s: string) {
  const map: Record<string, string> = {
    settled: "green", pending: "amber", new: "blue", expired: "gray", invalid: "red",
  };
  return map[s] ?? "gray";
}

function planBadge(p: string) {
  const map: Record<string, string> = { enterprise: "violet", pro: "blue", free: "gray" };
  return map[p] ?? "gray";
}

function satsToDisplay(sats: number) {
  if (sats === 0) return "—";
  if (sats >= 1_000_000) return `${(sats / 1_000_000).toFixed(2)}M sats`;
  return `${sats.toLocaleString()} sats`;
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function ConfDots({ count }: { count: number }) {
  const needed = 6;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
      {Array.from({ length: needed }).map((_, j) => (
        <span
          key={j}
          style={{
            width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
            background: j < count
              ? count >= 6 ? "var(--d-green)" : "var(--d-amber)"
              : "var(--d-border2)",
          }}
        />
      ))}
      <span style={{ fontSize: "0.72rem", color: "var(--d-subtle)", marginLeft: 4 }}>{count}/6</span>
    </div>
  );
}

export default function BillingView({ invoices }: { invoices: Invoice[] }) {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search") ?? "";
  const statusQuery = searchParams.get("status") ?? "";
  const planQuery = searchParams.get("plan") ?? "";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const totalRevenue = invoices.filter((i) => i.status === "settled").reduce((s, i) => s + i.amountUsd, 0);
  const pendingCount = invoices.filter((i) => i.status === "pending").length;
  const expiredCount = invoices.filter((i) => i.status === "expired").length;
  const pendingUsd = invoices.filter((i) => i.status === "pending").reduce((sum, i) => sum + i.amountUsd, 0);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return invoices.filter((inv) => {
      const matchSearch =
        !q ||
        inv.clientEmail.toLowerCase().includes(q) ||
        inv.btcpayId.toLowerCase().includes(q);
      const matchStatus = !statusFilter || inv.status === statusFilter;
      const matchPlan = !planFilter || inv.plan === planFilter;
      return matchSearch && matchStatus && matchPlan;
    });
  }, [invoices, search, statusFilter, planFilter]);

  useEffect(() => { setSearch(searchQuery); }, [searchQuery]);
  useEffect(() => { setStatusFilter(statusQuery); }, [statusQuery]);
  useEffect(() => { setPlanFilter(planQuery); }, [planQuery]);
  useEffect(() => { setPage(1); }, [search, statusFilter, planFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <div className="dash-topbar">
        <div className="dash-topbar-crumbs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="1" y="4" width="22" height="16" rx="2" />
            <line x1="1" y1="10" x2="23" y2="10" />
          </svg>
          <span>Control plane</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="dash-crumb-active">Billing</span>
        </div>
        <div className="dash-topbar-actions">
          <span className="dash-pill green">
            <span className="dash-pill-dot" />
            ${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })} settled
          </span>
          {pendingCount > 0 && (
            <span className="dash-pill amber">
              <span className="dash-pill-dot" />
              {pendingCount} pending
            </span>
          )}
        </div>
      </div>

      <div className="dash-page">
        <div className="dash-card">
          <div className="tbl-insights">
            <div className="tbl-insight">
              <span className="tbl-insight-label">Pending revenue</span>
              <span className="tbl-insight-value">${pendingUsd.toFixed(0)}</span>
              <span className="tbl-insight-note">invoice value waiting for chain settlement</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Expired invoices</span>
              <span className="tbl-insight-value">{expiredCount}</span>
              <span className="tbl-insight-note">check pricing, expiry windows, or payment UX</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Pending invoices</span>
              <span className="tbl-insight-value">{pendingCount}</span>
              <span className="tbl-insight-note">open payments still moving through confirmations</span>
            </div>
            <div className="tbl-insight">
              <span className="tbl-insight-label">Rows per page</span>
              <span className="tbl-insight-value">10</span>
              <span className="tbl-insight-note">kept compact for finance review and support work</span>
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
                placeholder="Search by email or invoice ID…"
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
              <option value="settled">Settled</option>
              <option value="pending">Pending</option>
              <option value="new">New</option>
              <option value="expired">Expired</option>
              <option value="invalid">Invalid</option>
            </select>
            <span className="tbl-count">{filtered.length} of {invoices.length}</span>
          </div>

          <div className="dash-table-wrap">
            {invoices.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <rect x="1" y="4" width="22" height="16" rx="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                </div>
                <strong>No invoices yet</strong>
                <p>
                  Invoices appear once BTCPay Server webhooks are connected.
                  POST to <code>/billing/webhooks/btcpay</code>.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="d-empty">
                <div className="d-empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <strong>No invoices match your filters</strong>
                <p>Try adjusting the search or filter options.</p>
              </div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th className="tbl-num">#</th>
                    <th>Invoice</th>
                    <th>Client</th>
                    <th className="col-md">Plan</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th className="col-md">Confirmations</th>
                    <th className="col-md">Settled</th>
                    <th className="col-lg">Created</th>
                    <th className="tbl-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((inv, i) => (
                    <tr key={inv.id}>
                      <td className="tbl-num">{(page - 1) * pageSize + i + 1}</td>
                      <td><span className="d-ip">{inv.btcpayId.replace("SEED_", "")}</span></td>
                      <td><span className="d-muted-text">{inv.clientEmail}</span></td>
                      <td className="col-md"><span className={`d-badge ${planBadge(inv.plan)}`}>{inv.plan}</span></td>
                      <td>
                        <div>
                          <div className="d-city">{inv.amountUsd > 0 ? `$${inv.amountUsd.toFixed(2)}` : "—"}</div>
                          <div className="d-country">{satsToDisplay(inv.amountSats)}</div>
                        </div>
                      </td>
                      <td><span className={`d-badge ${statusBadge(inv.status)}`}>{inv.status}</span></td>
                      <td className="col-md"><ConfDots count={inv.confirmations} /></td>
                      <td className="col-md"><span className="d-ago">{formatDate(inv.settledAt)}</span></td>
                      <td className="col-lg"><span className="d-ago">{formatDate(inv.createdAt)}</span></td>
                      <td className="tbl-actions-col">
                        <TableActions>
                          {inv.status !== "settled" && (
                            <MutationActionButton
                              body={{ action: "settle", confirmations: 6 }}
                              busyLabel="Settling…"
                              endpoint={`/api/admin/invoices/${inv.id}`}
                              label="Settle"
                            />
                          )}
                          {inv.status !== "expired" && inv.status !== "settled" && (
                            <MutationActionButton
                              body={{ action: "expire" }}
                              busyLabel="Expiring…"
                              endpoint={`/api/admin/invoices/${inv.id}`}
                              label="Expire"
                            />
                          )}
                          <ActionLink href={`/dashboard/clients?search=${encodeURIComponent(inv.clientEmail)}`} label="Client" />
                          <ActionExternalLink href={`mailto:${inv.clientEmail}`} label="Email" />
                          {inv.status === "settled" && <CopyActionButton value={inv.btcpayId} label="ID" />}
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
