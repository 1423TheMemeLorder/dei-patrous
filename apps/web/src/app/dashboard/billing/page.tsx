import { apiFetchJson } from "../../_lib/auth";

import BillingView from "./BillingView";

export const dynamic = "force-dynamic";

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

async function getInvoices(): Promise<Invoice[]> {
  const payload = await apiFetchJson<{ invoices?: Invoice[] }>("/billing/invoices", { invoices: [] });
  return payload.invoices ?? [];
}

export default async function BillingPage() {
  const invoices = await getInvoices();
  return <BillingView invoices={invoices} />;
}

