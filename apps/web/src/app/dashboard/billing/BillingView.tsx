"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "../components/Pagination";
import { CopyActionButton, MutationActionButton, TableActions } from "../components/TableActions";

type Invoice = {
  id: string;
  btcpayId: string;
  clientEmail: string;
  plan: string;
  amountSats: string;
  amountUsd: number;
  currency: string;
  status: string;
  confirmations: number;
  settledAt: string | null;
  expiresAt: string;
  createdAt: string;
};

const PAGE_SIZE = 12;

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(usd);
}

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fmtSats(sats: string) {
  return `₿${Number(sats).toLocaleString()}`;
}

const CONF_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function ConfirmationDots({ count, max = 6 }: { count: number; max?: number }) {
  return (
    <div className="conf-dots" title={`${count} confirmations`}>
      {CONF_SLOTS.slice(0, max).map((slot) => (
        <div key={slot} className={`conf-dot${slot < count ? " filled" : ""}`} />
      ))}
    </div>
  );
}

export default function BillingView({ invoices }: { invoices: Invoice[] }) {
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = invoices.filter((inv) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q || inv.clientEmail.toLowerCase().includes(q) || inv.btcpayId.toLowerCase().includes(q);
    const matchPlan = planFilter === "all" || inv.plan === planFilter;
    const matchStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchSearch && matchPlan && matchStatus;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const settledRevenue = invoices
    .filter((i) => i.status === "settled")
    .reduce((s, i) => s + Number(i.amountUsd), 0);
  const pendingCount = invoices.filter((i) => i.status === "pending").length;

  return (
    <>
      {/* Top bar */}
      <div className="topbar">
        <nav className="topbar-crumb">
          <Link href="/dashboard" style={{ color: "var(--text-3)", textDecoration: "none" }}>
            Dashboard
          </Link>
          <span style={{ color: "var(--text-4)", margin: "0 4px" }}>/</span>
          <span className="topbar-current">Billing</span>
        </nav>
        <div className="topbar-spacer" />
        <span className="badge badge-green">{money(settledRevenue)} settled</span>
        {pendingCount > 0 && <span className="badge badge-yellow">{pendingCount} pending</span>}
      </div>

      <div className="app-content">
        <div className="page-hdr">
          <div>
            <div className="page-title">Billing</div>
            <div className="page-sub">Bitcoin invoice management and payment lifecycle</div>
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="filters-bar" style={{ margin: 0, flex: 1 }}>
              <input
                className="input input-search"
                placeholder="Search email or invoice ID…"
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
                <option value="pending">Pending</option>
                <option value="settled">Settled</option>
                <option value="expired">Expired</option>
                <option value="invalid">Invalid</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="th-num">#</th>
                  <th>Invoice ID</th>
                  <th>Client</th>
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Confirmations</th>
                  <th>Settled</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={10}>
                      <div className="empty-state">
                        <div className="empty-title">No invoices found</div>
                      </div>
                    </td>
                  </tr>
                )}
                {paged.map((inv, i) => (
                  <tr key={inv.id}>
                    <td className="td-num">{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td className="td-mono" style={{ fontSize: 11.5 }}>
                      {inv.btcpayId.slice(0, 16)}…
                    </td>
                    <td>
                      <div className="td-primary">{inv.clientEmail}</div>
                    </td>
                    <td>
                      {inv.plan === "enterprise" ? (
                        <span className="badge badge-purple">Enterprise</span>
                      ) : inv.plan === "pro" ? (
                        <span className="badge badge-accent">Pro</span>
                      ) : (
                        <span className="badge badge-gray">Free</span>
                      )}
                    </td>
                    <td>
                      <div className="td-primary">{money(inv.amountUsd)}</div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: "var(--text-3)",
                          fontFamily: "var(--font-mono)",
                        }}
                      >
                        {fmtSats(inv.amountSats)}
                      </div>
                    </td>
                    <td>
                      {inv.status === "settled" && (
                        <span className="badge badge-green">Settled</span>
                      )}
                      {inv.status === "pending" && (
                        <span className="badge badge-yellow">Pending</span>
                      )}
                      {inv.status === "expired" && (
                        <span className="badge badge-gray">Expired</span>
                      )}
                      {inv.status === "invalid" && <span className="badge badge-red">Invalid</span>}
                    </td>
                    <td>
                      <ConfirmationDots count={inv.confirmations} />
                    </td>
                    <td className="td-muted">{fmtDate(inv.settledAt)}</td>
                    <td className="td-muted">{fmtDate(inv.createdAt)}</td>
                    <td className="td-actions">
                      <TableActions>
                        <CopyActionButton value={inv.btcpayId} label="Copy ID" />
                        {inv.status === "pending" && (
                          <MutationActionButton
                            action="settle"
                            url={`/api/admin/invoices/${inv.id}`}
                            label="Settle"
                            variant="success"
                            confirm="Manually settle this invoice?"
                          />
                        )}
                        {inv.status === "pending" && (
                          <MutationActionButton
                            action="expire"
                            url={`/api/admin/invoices/${inv.id}`}
                            label="Expire"
                            variant="danger"
                          />
                        )}
                        {inv.status === "settled" && (
                          <MutationActionButton
                            action="invalidate"
                            url={`/api/admin/invoices/${inv.id}`}
                            label="Invalidate"
                            variant="danger"
                            confirm="Invalidate this settled invoice?"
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
