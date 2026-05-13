import BillingView from "./BillingView";

export const dynamic = "force-dynamic";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:3001";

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
  try {
    const res = await fetch(`${API_BASE_URL}/billing/invoices`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { invoices?: Invoice[] };
    return data.invoices ?? [];
  } catch {
    return [];
  }
}

export default async function BillingPage() {
  const invoices = await getInvoices();
  return <BillingView invoices={invoices} />;
}

