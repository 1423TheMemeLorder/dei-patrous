import type { Metadata } from "next";
import { apiFetchJson } from "../../_lib/auth";
import ClientsView from "./ClientsView";

export const metadata: Metadata = {
  title: "Customers",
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
      <div className="page-hdr">
        <div>
          <div className="page-title">VPN subscribers</div>
          <div className="page-sub">
            Manage customer access, device limits, billing status, and support actions.
          </div>
        </div>
      </div>
      <ClientsView clients={clients.clients} invoices={invoices.invoices} />
    </div>
  );
}
