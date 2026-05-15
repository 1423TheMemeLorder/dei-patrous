import type { Metadata } from "next";
import { apiFetchJson } from "../../_lib/auth";
import BillingView from "./BillingView";

export const metadata: Metadata = {
  title: "Billing Ledger",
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

export default async function BillingPage() {
  const data = await apiFetchJson<{ invoices: Invoice[] }>("/billing/invoices", { invoices: [] });
  return <BillingView invoices={data.invoices} />;
}
