import type { Metadata } from "next";
import { apiFetchJson } from "../../_lib/auth";
import ClientsView from "./ClientsView";

export const metadata: Metadata = {
  title: "Clients & Billing",
};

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

export default async function ClientsPage() {
  const [clients, invoices] = await Promise.all([
    apiFetchJson<{ clients: Client[] }>("/clients", { clients: [] }),
    apiFetchJson<{ invoices: Invoice[] }>("/billing/invoices", { invoices: [] }),
  ]);

  return (
    <div className="app-content">
      <ClientsView clients={clients.clients} invoices={invoices.invoices} />
    </div>
  );
}
