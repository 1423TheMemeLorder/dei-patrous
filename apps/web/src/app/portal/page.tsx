import type { Metadata } from "next";
import { apiFetchJson, getSession } from "../_lib/auth";
import PortalView from "./PortalView";

export const metadata: Metadata = {
  title: "Client Portal",
};

type ClientProfile = {
  client: {
    id: string;
    name: string;
    email: string;
    plan: string;
    status: string;
    region: string;
    accessEndsAt: string | null;
    devices: number;
  };
  deviceLimit: number;
};

type Device = {
  id: string;
  name: string;
  platform: string;
  status: string;
  ipv4Address: string;
  lastConfigIssuedAt: string | null;
  lastSeenAt: string | null;
  node: { city: string; countryCode: string; publicIp: string } | null;
};

export default async function PortalPage() {
  const session = await getSession();
  const [profile, devicesData] = await Promise.all([
    apiFetchJson<ClientProfile | null>("/clients/me", null),
    apiFetchJson<{ devices: Device[] }>("/clients/me/devices", { devices: [] }),
  ]);

  return (
    <PortalView
      profile={profile}
      devices={devicesData.devices}
      accountName={session?.account.name ?? ""}
    />
  );
}
