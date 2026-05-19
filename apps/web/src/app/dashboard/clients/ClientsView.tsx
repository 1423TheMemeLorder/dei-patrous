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

type LedgerRow = {
  key: string;
  client: Client | null;
  invoice: Invoice | null;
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

const CONF_SLOTS = [0, 1, 2, 3, 4, 5];

function regionCC(region: string): string {
  return REGION_CC[region.toLowerCase()] ?? "";
}

function planBadge(plan: string) {
  if (plan === "enterprise") return <span className="badge badge-purple">Enterprise</span>;
  if (plan === "pro") return <span className="badge badge-accent">Pro</span>;
  return <span className="badge badge-gray">Free</span>;
}

function clientStatusBadge(status: string) {
  return status === "active" ? (
    <span className="badge badge-green">Active</span>
  ) : (
    <span className="badge badge-red">Suspended</span>
  );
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

function fmtSats(sats: string) {
  return `${Number(sats).toLocaleString()} sats`;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function ConfirmationDots({ count }: { count: number }) {
  return (
    <div className="conf-dots" title={`${count} confirmations`}>
      {CONF_SLOTS.map((slot) => (
        <div key={slot} className={`conf-dot${slot < count ? " filled" : ""}`} />
      ))}
    </div>
  );
}

function rowTime(row: LedgerRow) {
  return new Date(
    row.invoice?.createdAt ?? row.client?.lastPaidAt ?? row.client?.accessEndsAt ?? 0,
  ).getTime();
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

  const clientsByEmail = new Map(clients.map((client) => [client.email.toLowerCase(), client]));
  const invoicesByEmail = new Map<string, Invoice[]>();

  for (const invoice of invoices) {
    const key = invoice.clientEmail.toLowerCase();
    invoicesByEmail.set(key, [...(invoicesByEmail.get(key) ?? []), invoice]);
  }

  const rows = clients.flatMap<LedgerRow>((client) => {
    const clientInvoices = (invoicesByEmail.get(client.email.toLowerCase()) ?? []).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    if (clientInvoices.length === 0) {
      return [{ key: `client-${client.id}`, client, invoice: null }];
    }

    return clientInvoices.map((invoice) => ({
      key: `invoice-${invoice.id}`,
      client,
      invoice,
    }));
  });

  for (const invoice of invoices) {
    if (!clientsByEmail.has(invoice.clientEmail.toLowerCase())) {
      rows.push({ key: `invoice-${invoice.id}`, client: null, invoice });
    }
  }

  rows.sort((a, b) => rowTime(b) - rowTime(a));

  const filtered = rows.filter((row) => {
    const q = search.toLowerCase();
    const client = row.client;
    const invoice = row.invoice;
    const matchSearch =
      !q ||
      client?.name.toLowerCase().includes(q) ||
      client?.email.toLowerCase().includes(q) ||
      invoice?.clientEmail.toLowerCase().includes(q) ||
      invoice?.btcpayId.toLowerCase().includes(q);
    const matchPlan =
      planFilter === "all" || client?.plan === planFilter || invoice?.plan === planFilter;
    const matchStatus =
      statusFilter === "all" || client?.status === statusFilter || invoice?.status === statusFilter;
    return matchSearch && matchPlan && matchStatus;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const activeCount = clients.filter((c) => c.status === "active").length;
  const pendingCount = invoices.filter((i) => i.status === "pending").length;
  const settledRevenue = invoices
    .filter((i) => i.status === "settled")
    .reduce((s, i) => s + Number(i.amountUsd), 0);

  return (
    <div className="card">
      <div className="card-hdr">
        <div className="filters-bar" style={{ margin: 0, flex: 1 }}>
          <div style={{ minWidth: 180 }}>
            <div className="card-title">Clients & billing</div>
            <div className="card-sub">Account access, invoices, and settlement actions</div>
          </div>
          <input
            className="input input-search"
            placeholder="Search client, email, invoice ID..."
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
            <option value="active">Client: active</option>
            <option value="suspended">Client: suspended</option>
            <option value="pending">Invoice: pending</option>
            <option value="settled">Invoice: settled</option>
            <option value="expired">Invoice: expired</option>
            <option value="invalid">Invoice: invalid</option>
          </select>
          <div className="tbl-stats">
            <span className="tbl-stat">
              <span className="tbl-stat-val green">{activeCount}</span> active
            </span>
            <span className="tbl-stat">
              <span className="tbl-stat-val yellow">{pendingCount}</span> pending
            </span>
            <span className="tbl-stat">
              <span className="tbl-stat-val green">{money(settledRevenue)}</span> settled
            </span>
          </div>
        </div>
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
      <Table>
        <thead>
          <tr>
            <Th width={40}>#</Th>
            <Th>Account</Th>
            <Th>Plan / access</Th>
            <Th>Region</Th>
            <Th>Invoice</Th>
            <Th>Amount</Th>
            <Th>Confirmations</Th>
            <Th>Dates</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {paged.length === 0 && (
            <TableEmpty
              colSpan={9}
              title="No client or invoice records found"
              sub="Try adjusting your filters"
            />
          )}
          {paged.map((row, i) => {
            const client = row.client;
            const invoice = row.invoice;
            const accountEmail = client?.email ?? invoice?.clientEmail ?? "-";

            return (
              <Tr key={row.key}>
                <Td variant="num">{(page - 1) * pageSize + i + 1}</Td>
                <Td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="avatar">{initials(client?.name ?? accountEmail)}</div>
                    <div>
                      <div className="tbl-td--primary">
                        {client?.name ?? "Invoice-only account"}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-3)" }}>{accountEmail}</div>
                    </div>
                  </div>
                </Td>
                <Td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {planBadge(client?.plan ?? invoice?.plan ?? "free")}
                    {client ? (
                      clientStatusBadge(client.status)
                    ) : (
                      <span className="badge badge-gray">No client</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                    Access ends {formatDate(client?.accessEndsAt ?? null)}
                  </div>
                </Td>
                <Td>
                  {client?.region ? (
                    <span
                      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                      title={client.region}
                    >
                      <FlagImg cc={regionCC(client.region)} />
                      <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                        {client.region.toUpperCase()}
                      </span>
                    </span>
                  ) : (
                    <span className="tbl-td--muted">-</span>
                  )}
                  {client && (
                    <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                      {client.devices} device{client.devices === 1 ? "" : "s"}
                    </div>
                  )}
                </Td>
                <Td>
                  {invoice ? (
                    <>
                      <div
                        style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}
                      >
                        {invoiceStatusBadge(invoice.status)}
                        <span className="tbl-td--mono" style={{ fontSize: 11.5 }}>
                          {invoice.btcpayId.slice(0, 14)}...
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                        Created {formatDate(invoice.createdAt)}
                      </div>
                    </>
                  ) : (
                    <span className="tbl-td--muted">No invoices</span>
                  )}
                </Td>
                <Td>
                  {invoice ? (
                    <>
                      <div className="tbl-td--primary">{money(invoice.amountUsd)}</div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: "var(--text-3)",
                          fontFamily: "var(--font-mono)",
                        }}
                      >
                        {fmtSats(invoice.amountSats)}
                      </div>
                    </>
                  ) : (
                    <span className="tbl-td--muted">-</span>
                  )}
                </Td>
                <Td>
                  {invoice ? (
                    <ConfirmationDots count={invoice.confirmations} />
                  ) : (
                    <span className="tbl-td--muted">-</span>
                  )}
                </Td>
                <Td>
                  <div style={{ fontSize: 12, color: "var(--text-2)" }}>
                    Paid {formatDate(client?.lastPaidAt ?? invoice?.settledAt ?? null)}
                  </div>
                  {invoice && (
                    <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                      Expires {formatDate(invoice.expiresAt)}
                    </div>
                  )}
                </Td>
                <Td variant="actions">
                  <TableActions>
                    {client && <ActionLink href={`/dashboard/clients/${client.id}`} label="View" />}
                    {invoice && (
                      <ActionLink href={`/dashboard/billing/${invoice.id}`} label="Invoice" />
                    )}
                    {invoice && <CopyActionButton value={invoice.btcpayId} label="Copy ID" />}
                    {client && (
                      <MutationActionButton
                        action="send-reset-email"
                        url={`/api/admin/clients/${client.id}/actions`}
                        label="Reset"
                        variant="ghost"
                        confirm={`Send a password reset email to ${client.name}?`}
                      />
                    )}
                    {client?.status === "active" && (
                      <MutationActionButton
                        action="suspend"
                        url={`/api/admin/clients/${client.id}/actions`}
                        label="Suspend"
                        variant="danger"
                        confirm={`Suspend ${client.name}?`}
                      />
                    )}
                    {client?.status === "suspended" && (
                      <ReactivationActionButton
                        clientId={client.id}
                        clientName={client.name}
                        url={`/api/admin/clients/${client.id}/actions`}
                      />
                    )}
                    {invoice?.status === "pending" && (
                      <MutationActionButton
                        action="settle"
                        url={`/api/admin/invoices/${invoice.id}`}
                        label="Settle"
                        variant="success"
                        confirm="Manually settle this invoice?"
                      />
                    )}
                    {invoice?.status === "pending" && (
                      <MutationActionButton
                        action="expire"
                        url={`/api/admin/invoices/${invoice.id}`}
                        label="Expire"
                        variant="danger"
                        confirm="Expire this pending invoice? This cannot be undone."
                      />
                    )}
                    {invoice?.status === "settled" && (
                      <MutationActionButton
                        action="invalidate"
                        url={`/api/admin/invoices/${invoice.id}`}
                        label="Invalidate"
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
