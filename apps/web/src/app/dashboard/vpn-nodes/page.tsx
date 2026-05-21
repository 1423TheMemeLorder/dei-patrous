import type { Metadata } from "next";
import { apiFetchJson } from "../../_lib/auth";
import InfrastructureView from "./InfrastructureView";

export const metadata: Metadata = {
  title: "Network",
};

type Node = {
  id: string;
  city: string;
  countryCode: string;
  countryName: string;
  publicIp: string;
  listenPort: number;
  engine: string;
  hostname: string;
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
  handshakeAgeSeconds: number | null;
  wireguardPublicKey: string | null;
  enrolledAt: string;
  lastSeenAt: string;
};

type SettingsResponse = {
  settings: {
    nodeStaleAfterSeconds: number;
  };
};

export default async function VpnNodesPage() {
  const [nodes, settings] = await Promise.all([
    apiFetchJson<{ nodes: Node[] }>("/vpn/nodes", { nodes: [] }),
    apiFetchJson<SettingsResponse>("/settings", {
      settings: { nodeStaleAfterSeconds: Number(process.env.NODE_STALE_AFTER_SECONDS ?? 90) },
    }),
  ]);

  return (
    <div className="app-content">
      <InfrastructureView
        nodes={nodes.nodes}
        staleAfterSeconds={settings.settings.nodeStaleAfterSeconds}
      />
    </div>
  );
}
