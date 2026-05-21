import type { Client, Prisma, PrismaClient } from "@prisma/client";

import { generateWireGuardKeyPair } from "../auth/security.js";
import {
  getClientDeviceLimit,
  getDefaultDnsServer,
  getNodeStaleAfterSeconds,
} from "../settings/platform-settings.js";

type DbClient = Prisma.TransactionClient | PrismaClient;

function sanitizeFileSegment(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "device"
  );
}

function addCandidateHosts(cidr: string, usedIps: Set<string>, gateway: string) {
  const [network, prefix] = cidr.split("/");

  if (!network || prefix !== "24") {
    throw new Error(`Unsupported pool size ${cidr}; only /24 pools are supported right now.`);
  }

  const octets = network.split(".");
  if (octets.length !== 4) {
    throw new Error(`Invalid CIDR ${cidr}.`);
  }

  for (let host = 2; host <= 254; host += 1) {
    const candidate = `${octets[0]}.${octets[1]}.${octets[2]}.${host}`;
    if (candidate !== gateway && !usedIps.has(candidate)) {
      return candidate;
    }
  }

  return null;
}

function statusAllowsVpn(client: Pick<Client, "accessEndsAt" | "plan" | "status">) {
  if (client.status !== "active") {
    return false;
  }

  if (client.plan === "free") {
    return true;
  }

  return Boolean(client.accessEndsAt && client.accessEndsAt.getTime() > Date.now());
}

export async function getPlanDeviceLimit(_plan: string) {
  return getClientDeviceLimit();
}

export function ensureClientHasVpnAccess(
  client: Pick<Client, "accessEndsAt" | "email" | "plan" | "status">,
) {
  if (!statusAllowsVpn(client)) {
    throw new Error(`VPN access is not active for ${client.email}.`);
  }
}

async function selectNodeForClient(db: DbClient, region: string) {
  const staleCutoff = new Date(Date.now() - (await getNodeStaleAfterSeconds()) * 1000);

  const freshWhere = {
    adminState: "active",
    availableSlots: { gt: 0 },
    lastSeenAt: { gte: staleCutoff },
    wireguardPublicKey: { not: null },
  } as const;

  const provisionableWhere = {
    adminState: "active",
    availableSlots: { gt: 0 },
    wireguardPublicKey: { not: null },
  } as const;

  const regionNode = await db.vpnNode.findFirst({
    where: {
      ...freshWhere,
      city: region,
    },
    orderBy: [{ connectedClients: "asc" }, { availableSlots: "desc" }],
  });

  if (regionNode) {
    return regionNode;
  }

  const anyFreshNode = await db.vpnNode.findFirst({
    where: freshWhere,
    orderBy: [{ connectedClients: "asc" }, { availableSlots: "desc" }],
  });

  if (anyFreshNode) {
    return anyFreshNode;
  }

  const provisionableRegionNode = await db.vpnNode.findFirst({
    where: {
      ...provisionableWhere,
      city: region,
    },
    orderBy: [{ connectedClients: "asc" }, { availableSlots: "desc" }],
  });

  if (provisionableRegionNode) {
    return provisionableRegionNode;
  }

  return db.vpnNode.findFirst({
    where: provisionableWhere,
    orderBy: [{ connectedClients: "asc" }, { availableSlots: "desc" }],
  });
}

async function selectPoolAddress(db: DbClient, region: string) {
  const pools = await db.ipPool.findMany({
    where: { status: "active" },
    orderBy: [{ region: "asc" }, { assignedIps: "asc" }],
  });

  const orderedPools = [
    ...pools.filter((pool) => pool.region === region),
    ...pools.filter((pool) => pool.region !== region),
  ];

  for (const pool of orderedPools) {
    const usedRecords = await db.clientDevice.findMany({
      where: {
        poolId: pool.id,
        status: { not: "revoked" },
      },
      select: { ipv4Address: true },
    });
    const nextIpv4 = addCandidateHosts(
      pool.cidr,
      new Set(usedRecords.map((record) => record.ipv4Address)),
      pool.gateway,
    );

    if (nextIpv4) {
      return { ipv4Address: nextIpv4, pool };
    }
  }

  throw new Error("No active IP pool has free addresses available.");
}

function buildClientConfig(input: {
  dnsServer: string;
  ipv4Address: string;
  node: {
    city: string;
    countryCode: string;
    hostname: string;
    listenPort: number;
    publicIp: string;
    wireguardPublicKey: string | null;
  };
  privateKey: string;
}) {
  if (!input.node.wireguardPublicKey) {
    throw new Error(`Node ${input.node.hostname} is missing its WireGuard public key.`);
  }

  return [
    "[Interface]",
    `PrivateKey = ${input.privateKey}`,
    `Address = ${input.ipv4Address}/32`,
    `DNS = ${input.dnsServer}`,
    "",
    "[Peer]",
    `PublicKey = ${input.node.wireguardPublicKey}`,
    "AllowedIPs = 0.0.0.0/0, ::/0",
    `Endpoint = ${input.node.publicIp}:${input.node.listenPort}`,
    "PersistentKeepalive = 25",
    "",
    `# Exit region: ${input.node.countryCode}-${input.node.city}`,
  ].join("\n");
}

export async function listClientDevices(db: DbClient, clientId: string) {
  const devices = await db.clientDevice.findMany({
    where: { clientId },
    include: {
      node: {
        select: {
          city: true,
          countryCode: true,
          hostname: true,
          publicIp: true,
        },
      },
      pool: {
        select: {
          cidr: true,
          name: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return devices.map((device) => ({
    createdAt: device.createdAt.toISOString(),
    id: device.id,
    ipv4Address: device.ipv4Address,
    lastConfigIssuedAt: device.lastConfigIssuedAt?.toISOString() ?? null,
    lastSeenAt: device.lastSeenAt?.toISOString() ?? null,
    name: device.name,
    node: device.node
      ? {
          city: device.node.city,
          countryCode: device.node.countryCode,
          hostname: device.node.hostname,
          publicIp: device.node.publicIp,
        }
      : null,
    platform: device.platform,
    pool: device.pool,
    publicKeyPreview: `${device.publicKey.slice(0, 10)}...${device.publicKey.slice(-6)}`,
    status: device.status,
  }));
}

export async function syncClientDeviceEntitlements(
  db: DbClient,
  clientId: string,
  enabled: boolean,
) {
  if (enabled) {
    await db.clientDevice.updateMany({
      where: {
        clientId,
        status: "disabled",
      },
      data: { status: "active" },
    });
    return;
  }

  await db.clientDevice.updateMany({
    where: {
      clientId,
      status: "active",
    },
    data: { status: "disabled" },
  });
}

export async function issueClientDevice(
  db: DbClient,
  input: {
    accountId: string;
    client: Pick<
      Client,
      "accessEndsAt" | "devices" | "email" | "id" | "name" | "plan" | "region" | "status"
    >;
    deviceName: string;
    platform: string;
  },
) {
  ensureClientHasVpnAccess(input.client);

  const liveDeviceCount = await db.clientDevice.count({
    where: {
      clientId: input.client.id,
      status: { in: ["active", "disabled"] },
    },
  });

  const deviceLimit = await getPlanDeviceLimit(input.client.plan);
  if (liveDeviceCount >= deviceLimit) {
    throw new Error(`The ${input.client.plan} plan allows up to ${deviceLimit} devices.`);
  }

  const node = await selectNodeForClient(db, input.client.region);
  if (!node) {
    throw new Error("No active VPN node is ready to accept new client devices.");
  }

  const { ipv4Address, pool } = await selectPoolAddress(db, input.client.region);
  const dnsServer = await getDefaultDnsServer();
  const keys = generateWireGuardKeyPair();
  const issuedAt = new Date();

  const device = await db.clientDevice.create({
    data: {
      accountId: input.accountId,
      clientId: input.client.id,
      dnsServer,
      ipv4Address,
      lastConfigIssuedAt: issuedAt,
      name: input.deviceName,
      nodeId: node.id,
      platform: input.platform,
      poolId: pool.id,
      publicKey: keys.publicKey,
      status: "active",
    },
  });

  await db.ipPool.update({
    where: { id: pool.id },
    data: { assignedIps: { increment: 1 } },
  });

  await db.client.update({
    where: { id: input.client.id },
    data: { devices: { increment: 1 } },
  });

  const config = buildClientConfig({
    dnsServer,
    ipv4Address,
    node,
    privateKey: keys.privateKey,
  });

  return {
    config,
    device,
    fileName: `${sanitizeFileSegment(input.client.name)}-${sanitizeFileSegment(input.deviceName)}.conf`,
  };
}

export async function revokeClientDevice(
  db: DbClient,
  input: {
    clientId: string;
    deviceId: string;
  },
) {
  const device = await db.clientDevice.findFirst({
    where: {
      clientId: input.clientId,
      id: input.deviceId,
    },
  });

  if (!device) {
    throw new Error("Device not found.");
  }

  if (device.status === "revoked") {
    return device;
  }

  const revokedDevice = await db.clientDevice.update({
    where: { id: device.id },
    data: { status: "revoked" },
  });

  if (device.poolId) {
    await db.ipPool.update({
      where: { id: device.poolId },
      data: { assignedIps: { decrement: 1 } },
    });
  }

  await db.client.update({
    where: { id: input.clientId },
    data: { devices: { decrement: 1 } },
  });

  return revokedDevice;
}

export async function listDesiredPeersForNode(db: DbClient, nodeId: string) {
  const devices = await db.clientDevice.findMany({
    where: {
      nodeId,
      status: "active",
      client: {
        status: "active",
      },
    },
    select: {
      client: {
        select: {
          accessEndsAt: true,
          email: true,
          plan: true,
        },
      },
      id: true,
      ipv4Address: true,
      name: true,
      publicKey: true,
    },
  });

  return devices
    .filter(({ client }) =>
      statusAllowsVpn({
        accessEndsAt: client.accessEndsAt,
        plan: client.plan,
        status: "active",
      } as Pick<Client, "accessEndsAt" | "plan" | "status">),
    )
    .map((device) => ({
      allowedIpv4: `${device.ipv4Address}/32`,
      clientEmail: device.client.email,
      deviceId: device.id,
      deviceName: device.name,
      publicKey: device.publicKey,
    }));
}
