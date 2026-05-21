"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlagImg } from "../../components/FlagImg";
import { Table, TableEmpty, Td, Th, Tr } from "../../components/Table";
import { Pagination } from "../components/Pagination";
import { ActionLink, MutationActionButton, TableActions } from "../components/TableActions";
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

type SubscriberRow = Client & {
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
  if (status === "pending") return <span className="badge badge-yellow">Awaiting payment</span>;
  if (status === "new") return <span className="badge badge-blue">Open</span>;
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

function buildRows(clients: Client[], invoices: Invoice[]): SubscriberRow[] {
  const invoicesByEmail = new Map<string, Invoice[]>();

  for (const invoice of invoices) {
    const email = invoice.clientEmail.toLowerCase();
    invoicesByEmail.set(email, [...(invoicesByEmail.get(email) ?? []), invoice]);
  }

  for (const entries of invoicesByEmail.values()) {
    entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  return clients
    .map((client) => ({
      ...client,
      invoices: invoicesByEmail.get(client.email.toLowerCase()) ?? [],
    }))
    .sort((a, b) => {
      const aTime = new Date(latestInvoice(a.invoices)?.createdAt ?? a.lastPaidAt ?? 0).getTime();
      const bTime = new Date(latestInvoice(b.invoices)?.createdAt ?? b.lastPaidAt ?? 0).getTime();
      return bTime - aTime;
    });
}

function AddClientModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState({
    accessEndsAt: "",
    createAccount: true,
    email: "",
    name: "",
    plan: "pro",
    region: "Unassigned",
    status: "active",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...form,
          accessEndsAt: form.accessEndsAt
            ? new Date(`${form.accessEndsAt}T23:59:59`).toISOString()
            : null,
        }),
      });
      const payload = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) {
        setMessage({ type: "error", text: payload.error ?? "Client creation failed." });
        return;
      }
      setMessage({ type: "success", text: payload.message ?? "Client added." });
      router.refresh();
      setTimeout(onClose, 700);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      open
      className="modal-overlay"
      aria-labelledby="add-client-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !busy) onClose();
      }}
      tabIndex={-1}
    >
      <div className="modal" style={{ width: 560 }}>
        <div className="modal-hdr">
          <div className="modal-title" id="add-client-title">
            Add client
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close"
            disabled={busy}
          >
            <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body">
            {message && (
              <div className={`alert alert-${message.type}`} style={{ marginBottom: 14 }}>
                {message.text}
              </div>
            )}
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-field">
                <label className="form-label" htmlFor="manual-client-name">
                  Full name
                </label>
                <input
                  id="manual-client-name"
                  className="input w-full"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="manual-client-email">
                  Email
                </label>
                <input
                  id="manual-client-email"
                  className="input w-full"
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="manual-client-plan">
                  Plan
                </label>
                <select
                  id="manual-client-plan"
                  className="select w-full"
                  value={form.plan}
                  onChange={(event) => setForm({ ...form, plan: event.target.value })}
                >
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="manual-client-status">
                  Status
                </label>
                <select
                  id="manual-client-status"
                  className="select w-full"
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending setup</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="manual-client-region">
                  Region
                </label>
                <input
                  id="manual-client-region"
                  className="input w-full"
                  value={form.region}
                  onChange={(event) => setForm({ ...form, region: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="manual-client-access">
                  Access until
                </label>
                <input
                  id="manual-client-access"
                  className="input w-full"
                  type="date"
                  value={form.accessEndsAt}
                  onChange={(event) => setForm({ ...form, accessEndsAt: event.target.value })}
                />
                <div className="form-hint">Paid plans default to 30 days when left empty.</div>
              </div>
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 10, marginTop: 4 }}>
              <input
                type="checkbox"
                checked={form.createAccount}
                onChange={(event) => setForm({ ...form, createAccount: event.target.checked })}
              />
              <span className="form-label" style={{ margin: 0 }}>
                Create linked portal account
              </span>
            </label>
          </div>
          <div className="modal-ftr">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Adding..." : "Add client"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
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
  const [showAddClient, setShowAddClient] = useState(false);

  const rows = buildRows(clients, invoices);
  const filtered = rows.filter((row) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q || row.email.toLowerCase().includes(q) || row.name.toLowerCase().includes(q);
    const matchPlan = planFilter === "all" || row.plan === planFilter;
    const matchStatus = statusFilter === "all" || row.status === statusFilter;

    return matchSearch && matchPlan && matchStatus;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const activeCount = clients.filter((client) => client.status === "active").length;
  const suspendedCount = clients.filter((client) => client.status === "suspended").length;
  const deviceCount = clients.reduce((sum, client) => sum + client.devices, 0);
  const pendingInvoices = invoices.filter((invoice) => invoice.status === "pending");

  return (
    <>
      {showAddClient && <AddClientModal onClose={() => setShowAddClient(false)} />}
      <div className="card">
        <div className="table-toolbar">
          <div className="table-toolbar-main">
            <div className="table-controls">
              <input
                className="input input-search"
                placeholder="Search name or email..."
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
              </select>
              <div className="tbl-stats">
                <span className="tbl-stat">
                  <span className="tbl-stat-val green">{activeCount}</span> active
                </span>
                <span className="tbl-stat">
                  <span className="tbl-stat-val red">{suspendedCount}</span> suspended
                </span>
                <span className="tbl-stat">
                  <span className="tbl-stat-val">{deviceCount}</span> devices
                </span>
                <span className="tbl-stat">
                  <span className="tbl-stat-val yellow">{pendingInvoices.length}</span> pending
                  bills
                </span>
              </div>
            </div>
          </div>
          <div className="table-toolbar-footer">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowAddClient(true)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                  clipRule="evenodd"
                />
              </svg>
              Add client
            </button>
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
              <Th>Plan</Th>
              <Th>Status</Th>
              <Th>Devices</Th>
              <Th>Region</Th>
              <Th>Access until</Th>
              <Th>Billing</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 && (
              <TableEmpty
                colSpan={9}
                title="No subscribers found"
                sub="Try adjusting your filters"
              />
            )}
            {paged.map((row, index) => {
              const latest = latestInvoice(row.invoices);
              const pendingCount = row.invoices.filter(
                (invoice) => invoice.status === "pending",
              ).length;
              const settledCount = row.invoices.filter(
                (invoice) => invoice.status === "settled",
              ).length;
              const pendingTotal = row.invoices
                .filter((invoice) => invoice.status === "pending")
                .reduce((sum, invoice) => sum + Number(invoice.amountUsd), 0);

              return (
                <Tr key={row.id}>
                  <Td variant="num">{(page - 1) * pageSize + index + 1}</Td>
                  <Td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div className="avatar">{initials(row.name)}</div>
                      <div>
                        <div className="tbl-td--primary">{row.name}</div>
                        <div style={{ fontSize: 12, color: "var(--text-3)" }}>{row.email}</div>
                      </div>
                    </div>
                  </Td>
                  <Td>{planBadge(row.plan)}</Td>
                  <Td>{clientStatusBadge(row.status)}</Td>
                  <Td>
                    <div className="tbl-td--primary">{row.devices} / 3</div>
                    <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                      active devices
                    </div>
                  </Td>
                  <Td>
                    {row.region ? (
                      <span
                        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                        title={row.region}
                      >
                        <FlagImg cc={regionCC(row.region)} />
                        <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                          {row.region.toUpperCase()}
                        </span>
                      </span>
                    ) : (
                      <span className="tbl-td--muted">-</span>
                    )}
                  </Td>
                  <Td variant="muted">{formatDate(row.accessEndsAt)}</Td>
                  <Td>
                    {row.plan === "free" ? (
                      <>
                        <span className="badge badge-gray">Free plan</span>
                        <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                          No payment required
                        </div>
                      </>
                    ) : latest ? (
                      <>
                        <div
                          style={{
                            display: "flex",
                            gap: 6,
                            flexWrap: "wrap",
                            alignItems: "center",
                          }}
                        >
                          {invoiceStatusBadge(latest.status)}
                        </div>
                        <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5 }}>
                          {pendingCount > 0
                            ? `${money(pendingTotal)} awaiting payment`
                            : `${settledCount} settled invoice${settledCount === 1 ? "" : "s"}`}
                        </div>
                      </>
                    ) : (
                      <span className="tbl-td--muted">No billing</span>
                    )}
                  </Td>
                  <Td variant="actions">
                    <TableActions label="Subscriber">
                      <ActionLink href={`/dashboard/clients/${row.id}`} label="Open profile" />
                      <MutationActionButton
                        action="send-reset-email"
                        url={`/api/admin/clients/${row.id}/actions`}
                        label="Send reset"
                        variant="ghost"
                        confirm={`Send a password reset email to ${row.name}?`}
                      />
                      {row.status === "active" && (
                        <MutationActionButton
                          action="suspend"
                          url={`/api/admin/clients/${row.id}/actions`}
                          label="Suspend"
                          variant="danger"
                          confirm={`Suspend VPN access for ${row.name}?`}
                        />
                      )}
                      {row.status === "suspended" && (
                        <ReactivationActionButton
                          clientId={row.id}
                          clientName={row.name}
                          url={`/api/admin/clients/${row.id}/actions`}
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
    </>
  );
}
