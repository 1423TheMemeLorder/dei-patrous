import { apiFetchJson } from "../../_lib/auth";

import ClientsView from "./ClientsView";

export const dynamic = "force-dynamic";

type Client = {
  accessEndsAt: string | null;
  id: string;
  lastInvoiceBtcpayId: string | null;
  lastPaidAt: string | null;
  name: string;
  email: string;
  plan: string;
  status: string;
  region: string;
  devices: number;
  joinedAt: string;
};

async function getClients(): Promise<Client[]> {
  const payload = await apiFetchJson<{ clients: Client[] }>("/clients", { clients: [] });
  return payload.clients;
}

export default async function ClientsPage() {
  const clients = await getClients();
  return <ClientsView clients={clients} />;
}
