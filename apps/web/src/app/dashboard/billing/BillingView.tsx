"use client";

import { useState } from "react";
import { Pagination } from "../components/Pagination";
import { CopyActionButton, MutationActionButton, TableActions } from "../components/TableActions";
import { Table, Td, Th, TableEmpty, Tr } from "../../components/Table";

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
  const [pageSize, setPageSize] = useState(10);

  const filtered = invoices.filter((inv) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q || inv.clientEmail.toLowerCase().includes(q) || inv.btcpayId.toLowerCase().includes(q);
    const matchPlan = planFilter === "all" || inv.plan === planFilter;
    const matchStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchSearch && matchPlan && matchStatus;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const settledRevenue = invoices
    .filter((i) => i.status === "settled")
    .reduce((s, i) => s + Number(i.amountUsd), 0);
  const pendingCount = invoices.filter((i) => i.status === "pending").length;

  return (
    <>
      <div className="app-content">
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
              <div className="tbl-stats">
                <span className="tbl-stat"><span className="tbl-stat-val yellow">{pendingCount}</span> pending</span>
                <span className="tbl-stat"><span className="tbl-stat-val green">{money(settledRevenue)}</span> settled</span>
                <span className="tbl-stat"><span className="tbl-stat-val">{invoices.length}</span> total</span>
              </div>
            </div>
            <Pagination page={page} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
          </div>
          <Table>
            <thead>
              <tr>
                <Th width={40}>#</Th>
                <Th>Invoice ID</Th>
                <Th>Client</Th>
                <Th>Plan</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th>Confirmations</Th>
                <Th>Settled</Th>
                <Th>Created</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 && (
                <TableEmpty colSpan={10} title="No invoices found" />
              )}
              {paged.map((inv, i) => (
                <Tr key={inv.id}>
                  <Td variant="num">{(page - 1) * pageSize + i + 1}</Td>
                  <Td variant="mono" style={{ fontSize: 11.5 }}>
                    {inv.btcpayId.slice(0, 16)}…
                  </Td>
                  <Td variant="primary">{inv.clientEmail}</Td>
                  <Td>
                    {inv.plan === "enterprise" ? (
                      <span className="badge badge-purple">Enterprise</span>
                    ) : inv.plan === "pro" ? (
                      <span className="badge badge-accent">Pro</span>
                    ) : (
                      <span className="badge badge-gray">Free</span>
                    )}
                  </Td>
                  <Td>
                    <div className="tbl-td--primary">{money(inv.amountUsd)}</div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "var(--text-3)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {fmtSats(inv.amountSats)}
                    </div>
                  </Td>
                  <Td>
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
                  </Td>
                  <Td>
                    <ConfirmationDots count={inv.confirmations} />
                  </Td>
                  <Td variant="muted">{fmtDate(inv.settledAt)}</Td>
                  <Td variant="muted">{fmtDate(inv.createdAt)}</Td>
                  <Td variant="actions">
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
                          confirm="Expire this pending invoice? This cannot be undone."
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
