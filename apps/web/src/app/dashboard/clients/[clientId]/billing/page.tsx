import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { apiFetchJson } from "../../../../_lib/auth";
import { Table, TableEmpty, Td, Th, Tr } from "../../../../components/Table";
import { BillingFilters } from "./BillingFilters";

export const metadata: Metadata = { title: "Client Billing" };

type BillingResponse = {
  client: { email: string; id: string; name: string };
  commercial: { settledRevenueUsd: number; totalTransactions: number };
  transactions: Array<{
    amountSats: number;
    amountUsd: number;
    btcpayId: string;
    confirmations: number;
    createdAt: string;
    currency: string;
    expiresAt: string;
    id: string;
    plan: string;
    provisionedAt: string | null;
    settledAt: string | null;
    status: string;
  }>;
};

function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    minimumFractionDigits: 2,
    style: "currency",
  }).format(usd);
}

function planBadge(plan: string) {
  if (plan === "enterprise") return <span className="badge badge-purple">Enterprise</span>;
  if (plan === "pro") return <span className="badge badge-accent">Pro</span>;
  return <span className="badge badge-gray">Free</span>;
}

function invoiceBadge(status: string) {
  if (status === "settled") return <span className="badge badge-green">Settled</span>;
  if (status === "pending") return <span className="badge badge-yellow">Pending</span>;
  if (status === "expired" || status === "invalid") {
    return <span className="badge badge-red">{titleCase(status)}</span>;
  }
  return <span className="badge badge-gray">{titleCase(status)}</span>;
}

export default async function ClientBillingPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ clientId }, sp] = await Promise.all([params, searchParams]);

  const data = await apiFetchJson<BillingResponse | null>(
    `/clients/${clientId}/transactions`,
    null,
  );

  if (!data) notFound();

  const { client, commercial, transactions } = data;

  // ── Parse search params ──
  const statusFilter = typeof sp.status === "string" ? sp.status : "all";
  const planFilter = typeof sp.plan === "string" ? sp.plan : "all";
  const searchFilter = typeof sp.q === "string" ? sp.q.trim() : "";
  const pageSize = Math.max(1, Math.min(100, Number(sp.size) || 10));
  const page = Math.max(1, Number(sp.page) || 1);

  // ── Filter ──
  let filtered = transactions as BillingResponse["transactions"];

  if (statusFilter !== "all") {
    filtered = filtered.filter((t) => t.status === statusFilter);
  }
  if (planFilter !== "all") {
    filtered = filtered.filter((t) => t.plan === planFilter);
  }
  if (searchFilter) {
    const q = searchFilter.toLowerCase();
    filtered = filtered.filter(
      (t) => t.btcpayId.toLowerCase().includes(q) || t.id.toLowerCase().includes(q),
    );
  }

  // ── Sort newest first ──
  filtered = [...filtered].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  // ── Paginate ──
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  // ── Stats from all transactions ──
  const pendingRevenue = transactions
    .filter((t) => t.status === "pending")
    .reduce((sum, t) => sum + t.amountUsd, 0);
  const settledCount = transactions.filter((t) => t.status === "settled").length;
  const pendingCount = transactions.filter((t) => t.status === "pending").length;

  return (
    <div className="app-content client-page">
      <nav className="client-nav">
        <Link href="/dashboard/clients" className="client-nav-back">
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          All Clients
        </Link>
        <span className="client-nav-sep">/</span>
        <Link href={`/dashboard/clients/${clientId}`} className="client-nav-back">
          {client.name}
        </Link>
        <span className="client-nav-sep">/</span>
        <span className="client-nav-current">Billing</span>
      </nav>

      <div className="page-hdr">
        <div>
          <div className="page-title">Billing history</div>
          <div className="page-sub">All invoices for {client.email}</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total invoices</div>
          <div className="stat-value">{commercial.totalTransactions}</div>
          <div className="stat-sub">
            {settledCount} settled · {pendingCount} pending
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Settled revenue</div>
          <div className="stat-value" style={{ fontSize: 22 }}>
            {money(commercial.settledRevenueUsd)}
          </div>
          <div className="stat-sub">Confirmed payments</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending revenue</div>
          <div className="stat-value" style={{ fontSize: 22 }}>
            {money(pendingRevenue)}
          </div>
          <div className="stat-sub">Awaiting confirmation</div>
        </div>
      </div>

      <section className="card">
        <div className="card-hdr">
          <div>
            <div className="card-title">All invoices</div>
            <div className="card-sub">{commercial.totalTransactions} total — newest first</div>
          </div>
        </div>

        <Suspense>
          <BillingFilters
            total={transactions.length}
            filtered={filtered.length}
            page={safePage}
            pageSize={pageSize}
            totalPages={totalPages}
            statusFilter={statusFilter}
            planFilter={planFilter}
            searchFilter={searchFilter}
          />
        </Suspense>

        <Table>
          <thead>
            <tr>
              <Th>Invoice ID</Th>
              <Th>Status</Th>
              <Th>Plan</Th>
              <Th>Amount (USD)</Th>
              <Th>Amount (sats)</Th>
              <Th>Created</Th>
              <Th>Settled</Th>
              <Th>Bill</Th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <TableEmpty colSpan={8} title="No invoices found" sub="Try adjusting your filters." />
            ) : (
              pageItems.map((invoice) => (
                <Tr key={invoice.id}>
                  <Td>
                    <span className="client-table-primary">
                      #{invoice.btcpayId.slice(0, 12).toUpperCase()}
                    </span>
                    <div className="client-table-sub">{invoice.confirmations} confirmations</div>
                  </Td>
                  <Td>{invoiceBadge(invoice.status)}</Td>
                  <Td>{planBadge(invoice.plan)}</Td>
                  <Td>
                    <span className="client-table-primary">{money(invoice.amountUsd)}</span>
                  </Td>
                  <Td variant="mono">{invoice.amountSats.toLocaleString()}</Td>
                  <Td variant="muted">{formatDateTime(invoice.createdAt)}</Td>
                  <Td variant="muted">{formatDateTime(invoice.settledAt)}</Td>
                  <Td>
                    <Link
                      href={`/dashboard/billing/${invoice.id}`}
                      className="btn btn-secondary btn-xs"
                    >
                      View PDF
                    </Link>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>

        {totalPages > 1 && (
          <div className="act-table-footer">
            <Suspense>
              <BillingFilters
                total={transactions.length}
                filtered={filtered.length}
                page={safePage}
                pageSize={pageSize}
                totalPages={totalPages}
                statusFilter={statusFilter}
                planFilter={planFilter}
                searchFilter={searchFilter}
              />
            </Suspense>
          </div>
        )}
      </section>
    </div>
  );
}
