import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetchJson } from "../../../_lib/auth";
import PrintButton from "./PrintButton";

export const metadata: Metadata = {
  title: "Invoice",
};

type InvoiceDetail = {
  invoice: {
    id: string;
    btcpayId: string;
    clientEmail: string;
    plan: string;
    amountSats: number;
    amountUsd: number;
    currency: string;
    status: string;
    confirmations: number;
    settledAt: string | null;
    provisionedAt: string | null;
    expiresAt: string;
    createdAt: string;
  };
  client: {
    id: string;
    name: string;
    email: string;
    plan: string;
  } | null;
};

type SettingsResponse = {
  settings: {
    billingEmail: string;
    providerName: string;
    supportEmail: string;
  };
};

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function money(usd: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(usd);
}

function planLabel(plan: string) {
  return `${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan — 30-day access`;
}

const STATUS_INFO: Record<string, { label: string; color: string }> = {
  settled: { label: "PAID", color: "var(--green)" },
  pending: { label: "PENDING", color: "var(--yellow)" },
  expired: { label: "EXPIRED", color: "var(--text-3)" },
  invalid: { label: "VOID", color: "var(--red)" },
};

export default async function InvoicePage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  const [data, settingsData] = await Promise.all([
    apiFetchJson<InvoiceDetail | null>(`/billing/invoices/${invoiceId}`, null),
    apiFetchJson<SettingsResponse>("/settings", {
      settings: {
        billingEmail: process.env.BILLING_EMAIL ?? "billing@example.com",
        providerName: process.env.PROVIDER_NAME ?? "Dei Patrous",
        supportEmail: process.env.SUPPORT_EMAIL ?? "support@example.com",
      },
    }),
  ]);
  if (!data) notFound();

  const { invoice, client } = data;
  const provider = settingsData.settings;
  const statusInfo = STATUS_INFO[invoice.status] ?? {
    label: invoice.status.toUpperCase(),
    color: "var(--text-2)",
  };
  const shortId = invoice.btcpayId.slice(0, 14).toUpperCase();

  return (
    <div className="app-content">
      {/* Toolbar (hidden on print) */}
      <div className="inv-toolbar no-print">
        <Link href="/dashboard/clients" className="btn btn-ghost" style={{ gap: 6 }}>
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          Back to Customers
        </Link>
        <PrintButton />
      </div>

      {/* Invoice document */}
      <div className="inv-doc">
        {/* Header */}
        <div className="inv-header">
          <div className="inv-brand">
            <div className="inv-brand-name">{provider.providerName.toUpperCase()}</div>
            <div className="inv-brand-sub">Secure VPN Infrastructure</div>
          </div>
          <div className="inv-meta">
            <div className="inv-meta-label">INVOICE</div>
            <div className="inv-meta-id">#{shortId}</div>
            <div
              style={{
                display: "inline-block",
                marginTop: 8,
                padding: "4px 12px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: statusInfo.color,
                border: `1px solid ${statusInfo.color}`,
                background: `color-mix(in srgb, ${statusInfo.color} 12%, transparent)`,
              }}
            >
              {statusInfo.label}
            </div>
          </div>
        </div>

        <div className="inv-divider" />

        {/* Parties */}
        <div className="inv-parties">
          <div className="inv-party">
            <div className="inv-party-label">FROM</div>
            <div className="inv-party-name">{provider.providerName}</div>
            <div className="inv-party-detail">{provider.billingEmail}</div>
            <div className="inv-party-detail">Secure Infrastructure Services</div>
          </div>
          <div className="inv-dates">
            <div className="inv-date-row">
              <span className="inv-date-key">Issue date</span>
              <span className="inv-date-val">{fmt(invoice.createdAt)}</span>
            </div>
            <div className="inv-date-row">
              <span className="inv-date-key">Expiry date</span>
              <span className="inv-date-val">{fmt(invoice.expiresAt)}</span>
            </div>
            {invoice.settledAt && (
              <div className="inv-date-row">
                <span className="inv-date-key">Settled on</span>
                <span className="inv-date-val" style={{ color: "var(--green)" }}>
                  {fmt(invoice.settledAt)}
                </span>
              </div>
            )}
          </div>
          <div className="inv-party">
            <div className="inv-party-label">BILL TO</div>
            <div className="inv-party-name">{client?.name ?? invoice.clientEmail}</div>
            <div className="inv-party-detail">{invoice.clientEmail}</div>
            {client && (
              <div className="inv-party-detail" style={{ textTransform: "capitalize" }}>
                {client.plan} Plan
              </div>
            )}
          </div>
        </div>

        <div className="inv-divider" />

        {/* Line items */}
        <table className="inv-table">
          <thead>
            <tr>
              <th className="inv-th">Description</th>
              <th className="inv-th inv-th-right">Qty</th>
              <th className="inv-th inv-th-right">Unit price</th>
              <th className="inv-th inv-th-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="inv-tr">
              <td className="inv-td">
                <div className="inv-item-name">{planLabel(invoice.plan)}</div>
                <div className="inv-item-sub">
                  VPN access · {invoice.currency} · Invoice {shortId}
                </div>
              </td>
              <td className="inv-td inv-td-right">1</td>
              <td className="inv-td inv-td-right">{money(invoice.amountUsd)}</td>
              <td className="inv-td inv-td-right" style={{ fontWeight: 600 }}>
                {money(invoice.amountUsd)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="inv-divider" />

        {/* Totals + Payment */}
        <div className="inv-bottom">
          <div className="inv-payment">
            <div className="inv-section-title">Payment details</div>
            <div className="inv-kv">
              <span className="inv-kv-key">Method</span>
              <span className="inv-kv-val">Bitcoin (BTCPay Server)</span>
            </div>
            <div className="inv-kv">
              <span className="inv-kv-key">Invoice ID</span>
              <span className="inv-kv-val inv-mono">{invoice.btcpayId}</span>
            </div>
            <div className="inv-kv">
              <span className="inv-kv-key">Confirmations</span>
              <span className="inv-kv-val">{invoice.confirmations} / 6</span>
            </div>
            <div className="inv-kv">
              <span className="inv-kv-key">Satoshis</span>
              <span className="inv-kv-val inv-mono">
                ₿{Number(invoice.amountSats).toLocaleString()} sats
              </span>
            </div>
          </div>

          <div className="inv-total-block">
            <div className="inv-subtotal-row">
              <span>Subtotal</span>
              <span>{money(invoice.amountUsd)}</span>
            </div>
            <div className="inv-subtotal-row">
              <span>Tax</span>
              <span>$0.00</span>
            </div>
            <div className="inv-divider" style={{ margin: "10px 0" }} />
            <div className="inv-total-row">
              <span>Total</span>
              <span>{money(invoice.amountUsd)}</span>
            </div>
            {invoice.status === "settled" && <div className="inv-paid-stamp">PAID</div>}
          </div>
        </div>

        {/* Footer */}
        <div className="inv-footer">
          <span>Dei-Patrous VPN · Secure Infrastructure Services</span>
          <span>
            Invoice {shortId} · Generated {fmt(new Date().toISOString())}
          </span>
        </div>
      </div>
    </div>
  );
}
