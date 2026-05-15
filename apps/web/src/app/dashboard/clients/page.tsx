import { apiFetchJson } from "../../_lib/auth";
import ClientsView from "./ClientsView";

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

export default async function ClientsPage() {
  const data = await apiFetchJson<{ clients: Client[] }>("/clients", { clients: [] });
  return <ClientsView clients={data.clients} />;
}
