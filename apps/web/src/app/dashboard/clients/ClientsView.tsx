"use client";

import { useState } from "react";
import { FlagImg } from "../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../components/Table";
import { Pagination } from "../components/Pagination";
import {
  ActionLink,
  CopyActionButton,
  MutationActionButton,
  TableActions,
} from "../components/TableActions";
import { ReactivationActionButton } from "./ReactivationAction";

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

type CustomerRow = {
  key: string;
  email: string;
  client: Client | null;
  invoices: Invoice[];
};

const REGION_CC: Record<string, string> = {
  frankfurt: "de",
  london: "gb",
  "new york": "us",
  toronto: "ca",
  singapore: "sg",
  sydney: "au",
  paris: "fr",
  tokyo: "jp",
  amsterdam: "nl",
  berlin: "de",
  chicago: "us",
  dallas: "us",
  "los angeles": "us",
  miami: "us",
  montreal: "ca",
  seattle: "us",
  stockholm: "se",
  zurich: "ch",
  dubai: "ae",
  "hong kong": "hk",
  mumbai: "in",
  seoul: "kr",
  taipei: "tw",
  warsaw: "pl",
  madrid: "es",
  rome: "it",
  milan: "it",
  brussels: "be",
  vienna: "at",
  prague: "cz",
  budapest: "hu",
  oslo: "no",
  copenhagen: "dk",
  helsinki: "fi",
  lisbon: "pt",
  athens: "gr",
};

function regionCC(region: string): string {
  return REGION_CC[region.toLowerCase()] ?? "";
}

function planBadge(plan: string) {
  if (plan === "enterprise") return <span className="badge badge-purple">Enterprise</span>;
  if (plan === "pro") return <span className="badge badge-accent">Pro</span>;
  return <span className="badge badge-gray">Free</span>;
}

function clientStatusBadge(status: string) {
  if (status === "active") return <span className="badge badge-green">Active</span>;
  if (status === "pending") return <span className="badge badge-yellow">Pending</span>;
  return <span className="badge badge-red">Suspended</span>;
}

function invoiceStatusBadge(status: string) {
  if (status === "settled") return <span className="badge badge-green">Settled</span>;
  if (status === "pending") return <span className="badge badge-yellow">Pending</span>;
  if (status === "invalid") return <span className="badge badge-red">Invalid</span>;
  return <span className="badge badge-gray">Expired</span>;
}

function formatDate(iso: string | null) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(usd);
}

function initials(value: string) {
  return value
    .split(/[ @._-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function latestInvoice(invoices: Invoice[]) {
  return invoices[0] ?? null;
}

function actionableInvoice(invoices: Invoice[]) {
  return (
    invoices.find((invoice) => invoice.status === "pending") ??
    invoices.find((invoice) => invoice.status === "settled") ??
    null
  );
}

function buildRows(clients: Client[], invoices: Invoice[]): CustomerRow[] {
  const invoicesByEmail = new Map<string, Invoice[]>();

  for (const invoice of invoices) {
    const email = invoice.clientEmail.toLowerCase();
    invoicesByEmail.set(email, [...(invoicesByEmail.get(email) ?? []), invoice]);
  }

  for (const entries of invoicesByEmail.values()) {
    entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const rows: CustomerRow[] = clients.map((client) => ({
    key: `client-${client.id}`,
    email: client.email,
    client,
    invoices: invoicesByEmail.get(client.email.toLowerCase()) ?? [],
  }));

  const clientEmails = new Set(clients.map((client) => client.email.toLowerCase()));
  for (const [email, emailInvoices] of invoicesByEmail) {
    if (!clientEmails.has(email)) {
      rows.push({
        key: `billing-contact-${email}`,
        email: emailInvoices[0]?.clientEmail ?? email,
        client: null,
        invoices: emailInvoices,
      });
    }
  }

  return rows.sort((a, b) => {
    const aTime = new Date(
      latestInvoice(a.invoices)?.createdAt ?? a.client?.lastPaidAt ?? 0,
    ).getTime();
    const bTime = new Date(
      latestInvoice(b.invoices)?.createdAt ?? b.client?.lastPaidAt ?? 0,
    ).getTime();
    return bTime - aTime;
  });
}

export default function ClientsView({
  clients,
  invoices,
}: {
  clients: Client[];
  invoices: Invoice[];
}) {
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const rows = buildRows(clients, invoices);
  const filtered = rows.filter((row) => {
    const q = search.toLowerCase();
    const latest = latestInvoice(row.invoices);
    const matchSearch =
      !q ||
      row.email.toLowerCase().includes(q) ||
      row.client?.name.toLowerCase().includes(q) ||
      latest?.btcpayId.toLowerCase().includes(q);
    const matchPlan =
      planFilter === "all" || row.client?.plan === planFilter || latest?.plan === planFilter;
    const hasPending = row.invoices.some((invoice) => invoice.status === "pending");
    const hasSettled = row.invoices.some((invoice) => invoice.status === "settled");
    const matchStatus =
      statusFilter === "all" ||
      row.client?.status === statusFilter ||
      (statusFilter === "pending-invoice" && hasPending) ||
      (statusFilter === "settled-invoice" && hasSettled) ||
      (statusFilter === "billing-contact" && !row.client);

    return matchSearch && matchPlan && matchStatus;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const activeCount = clients.filter((client) => client.status === "active").length;
  const pendingInvoices = invoices.filter((invoice) => invoice.status === "pending");
  const settledRevenue = invoices
    .filter((invoice) => invoice.status === "settled")
    .reduce((sum, invoice) => sum + Number(invoice.amountUsd), 0);

  return (
    <div className="card">
      <div className="table-toolbar">
        <div className="table-toolbar-main">
          <div className="table-controls">
            <input
              className="input input-search"
              placeholder="Search subscriber, email, latest invoice..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
            <select
              className="select"
              value={planFilter}
              onChange={(event) => {
                setPlanFilter(event.target.value);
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
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">All statuses</option>
              <option value="active">Active subscribers</option>
              <option value="pending">Pending subscribers</option>
              <option value="suspended">Suspended subscribers</option>
              <option value="pending-invoice">Has pending invoices</option>
              <option value="settled-invoice">Has settled invoices</option>
              <option value="billing-contact">Invoice-only contacts</option>
            </select>
            <div className="tbl-stats">
              <span className="tbl-stat">
                <span className="tbl-stat-val green">{activeCount}</span> active
              </span>
              <span className="tbl-stat">
                <span className="tbl-stat-val yellow">{pendingInvoices.length}</span> pending
                invoices
              </span>
              <span className="tbl-stat">
                <span className="tbl-stat-val green">{money(settledRevenue)}</span> settled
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
            onPageSize={(nextPageSize) => {
              setPageSize(nextPageSize);
              setPage(1);
            }}
          />
        </div>
      </div>
      <Table>
        <thead>
          <tr>
            <Th width={40}>#</Th>
            <Th>Subscriber</Th>
            <Th>Access</Th>
            <Th>Region / devices</Th>
            <Th>Invoices</Th>
            <Th>Latest invoice</Th>
            <Th>Revenue</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {paged.length === 0 && (
            <TableEmpty colSpan={8} title="No customers found" sub="Try adjusting your filters" />
          )}
          {paged.map((row, index) => {
            const latest = latestInvoice(row.invoices);
            const actionable = actionableInvoice(row.invoices);
            const pendingCount = row.invoices.filter(
              (invoice) => invoice.status === "pending",
            ).length;
            const settledCount = row.invoices.filter(
              (invoice) => invoice.status === "settled",
            ).length;
            const settledTotal = row.invoices
              .filter((invoice) => invoice.status === "settled")
              .reduce((sum, invoice) => sum + Number(invoice.amountUsd), 0);
            const pendingTotal = row.invoices
              .filter((invoice) => invoice.status === "pending")
              .reduce((sum, invoice) => sum + Number(invoice.amountUsd), 0);

            return (
              <Tr key={row.key}>
                <Td variant="num">{(page - 1) * pageSize + index + 1}</Td>
                <Td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="avatar">{initials(row.client?.name ?? row.email)}</div>
                    <div>
                      <div className="tbl-td--primary">
                        {row.client?.name ?? "Invoice-only contact"}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-3)" }}>{row.email}</div>
                    </div>
                  </div>
                </Td>
                <Td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {planBadge(row.client?.plan ?? latest?.plan ?? "free")}
                    {row.client ? (
                      clientStatusBadge(row.client.status)
                    ) : (
                      <span className="badge badge-gray">No account</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                    Access ends {formatDate(row.client?.accessEndsAt ?? null)}
                  </div>
                </Td>
                <Td>
                  {row.client?.region ? (
                    <span
                      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                      title={row.client.region}
                    >
                      <FlagImg cc={regionCC(row.client.region)} />
                      <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                        {row.client.region.toUpperCase()}
                      </span>
                    </span>
                  ) : (
                    <span className="tbl-td--muted">-</span>
                  )}
                  {row.client && (
                    <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                      {row.client.devices} device{row.client.devices === 1 ? "" : "s"}
                    </div>
                  )}
                </Td>
                <Td>
                  <div className="tbl-td--primary">
                    {row.invoices.length} invoice{row.invoices.length === 1 ? "" : "s"}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                    {pendingCount} pending / {settledCount} settled
                  </div>
                </Td>
                <Td>
                  {latest ? (
                    <>
                      <div
                        style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}
                      >
                        {invoiceStatusBadge(latest.status)}
                        <span className="tbl-td--mono" style={{ fontSize: 11.5 }}>
                          {latest.btcpayId.slice(0, 14)}...
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                        {money(latest.amountUsd)} / {formatDate(latest.createdAt)}
                      </div>
                    </>
                  ) : (
                    <span className="tbl-td--muted">No invoices</span>
                  )}
                </Td>
                <Td>
                  <div className="tbl-td--primary">{money(settledTotal)}</div>
                  <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                    {money(pendingTotal)} pending
                  </div>
                </Td>
                <Td variant="actions">
                  <TableActions>
                    {row.client && (
                      <ActionLink href={`/dashboard/clients/${row.client.id}`} label="View" />
                    )}
                    {row.client && (
                      <ActionLink
                        href={`/dashboard/clients/${row.client.id}/billing`}
                        label="Invoices"
                      />
                    )}
                    {latest && <CopyActionButton value={latest.btcpayId} label="Copy latest ID" />}
                    {row.client && (
                      <MutationActionButton
                        action="send-reset-email"
                        url={`/api/admin/clients/${row.client.id}/actions`}
                        label="Reset"
                        variant="ghost"
                        confirm={`Send a password reset email to ${row.client.name}?`}
                      />
                    )}
                    {row.client?.status === "active" && (
                      <MutationActionButton
                        action="suspend"
                        url={`/api/admin/clients/${row.client.id}/actions`}
                        label="Suspend"
                        variant="danger"
                        confirm={`Suspend ${row.client.name}?`}
                      />
                    )}
                    {row.client?.status === "suspended" && (
                      <ReactivationActionButton
                        clientId={row.client.id}
                        clientName={row.client.name}
                        url={`/api/admin/clients/${row.client.id}/actions`}
                      />
                    )}
                    {actionable?.status === "pending" && (
                      <MutationActionButton
                        action="settle"
                        url={`/api/admin/invoices/${actionable.id}`}
                        label="Settle latest pending"
                        variant="success"
                        confirm="Manually settle this pending invoice?"
                      />
                    )}
                    {actionable?.status === "pending" && (
                      <MutationActionButton
                        action="expire"
                        url={`/api/admin/invoices/${actionable.id}`}
                        label="Expire latest pending"
                        variant="danger"
                        confirm="Expire this pending invoice? This cannot be undone."
                      />
                    )}
                    {actionable?.status === "settled" && (
                      <MutationActionButton
                        action="invalidate"
                        url={`/api/admin/invoices/${actionable.id}`}
                        label="Invalidate latest settled"
                        variant="danger"
                        confirm="Invalidate this settled invoice?"
                      />
                    )}
                  </TableActions>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    </div>
  );
}
