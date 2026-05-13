import ClientsView from "./ClientsView";

export const dynamic = "force-dynamic";

type Client = {
  id: string;
  name: string;
  email: string;
  plan: string;
  status: string;
  region: string;
  devices: number;
  joinedAt: string;
};

async function getClients(): Promise<Client[]> {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  try {
    const res = await fetch(`${apiBaseUrl}/clients`, { cache: "no-store" });
    if (!res.ok) return [];
    const payload = (await res.json()) as { clients: Client[] };
    return payload.clients;
  } catch {
    return [];
  }
}

export default async function ClientsPage() {
  const clients = await getClients();
  return <ClientsView clients={clients} />;
}
