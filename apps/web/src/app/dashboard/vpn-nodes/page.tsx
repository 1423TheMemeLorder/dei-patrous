import type { Metadata } from "next";
import { apiFetchJson } from "../../_lib/auth";
import VpnNodesView from "./VpnNodesView";

export const metadata: Metadata = {
  title: "Edge Nodes",
};

type Node = {
  id: string;
  city: string;
  countryCode: string;
  countryName: string;
  publicIp: string;
  listenPort: number;
  engine: string;
  agentVersion: string;
  adminState: string;
  availableSlots: number;
  connectedClients: number;
  cpuLoadPct: number | null;
  memoryUsedPct: number | null;
  latencyMs: number | null;
  packetLossPct: number | null;
  rxMbps: number | null;
  txMbps: number | null;
  wireguardPublicKey: string | null;
  enrolledAt: string;
  lastSeenAt: string;
};

export default async function VpnNodesPage() {
  const data = await apiFetchJson<{ nodes: Node[] }>("/vpn/nodes", { nodes: [] });
  return <VpnNodesView nodes={data.nodes} />;
}
