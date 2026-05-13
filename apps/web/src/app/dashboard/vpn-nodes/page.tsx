import VpnNodesView from "./VpnNodesView";

export const dynamic = "force-dynamic";

type VpnNode = {
  agentVersion: string;
  adminState: string;
  availableSlots: number;
  city: string;
  connectedClients: number;
  countryCode: string;
  countryName: string;
  cpuLoadPct: number | null;
  handshakeAgeSeconds: number | null;
  hostname: string;
  id: string;
  lastSeenAt: string;
  latencyMs: number | null;
  memoryUsedPct: number | null;
  packetLossPct: number | null;
  publicIp: string;
  rxMbps: number | null;
  status: "online" | "stale";
  txMbps: number | null;
};

async function getVpnNodes(): Promise<VpnNode[]> {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  try {
    const response = await fetch(`${apiBaseUrl}/vpn/nodes`, { cache: "no-store" });
    if (!response.ok) return [];
    const payload = (await response.json()) as { nodes: VpnNode[] };
    return payload.nodes;
  } catch {
    return [];
  }
}

export default async function VpnNodesPage() {
  const nodes = await getVpnNodes();
  return <VpnNodesView nodes={nodes} />;
}
