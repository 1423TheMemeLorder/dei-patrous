import { apiFetchJson } from "../_lib/auth";

import PortalView from "./PortalView";

export const dynamic = "force-dynamic";

type ClientPayload = {
  client: {
    accessEndsAt: string | null;
    devices: number;
    email: string;
    id: string;
    name: string;
    plan: string;
    region: string;
    status: string;
  };
  deviceLimit: number;
};

type DevicePayload = {
  devices: {
    createdAt: string;
    id: string;
    ipv4Address: string;
    lastConfigIssuedAt: string | null;
    lastSeenAt: string | null;
    name: string;
    node: {
      city: string;
      countryCode: string;
      hostname: string;
      publicIp: string;
    } | null;
    platform: string;
    pool: {
      cidr: string;
      name: string;
    } | null;
    publicKeyPreview: string;
    status: string;
  }[];
};

async function getPortalPayload() {
  const [clientPayload, devicesPayload] = await Promise.all([
    apiFetchJson<ClientPayload | null>("/clients/me", null),
    apiFetchJson<DevicePayload>("/clients/me/devices", { devices: [] }),
  ]);

  if (!clientPayload) {
    return null;
  }

  return {
    client: clientPayload.client,
    deviceLimit: clientPayload.deviceLimit,
    devices: devicesPayload.devices,
  };
}

export default async function PortalPage() {
  const payload = await getPortalPayload();

  if (!payload) {
    return null;
  }

  return <PortalView client={payload.client} deviceLimit={payload.deviceLimit} devices={payload.devices} />;
}