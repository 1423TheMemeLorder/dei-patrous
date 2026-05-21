import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";

import { env } from "../../lib/env.js";
import { prisma } from "../../lib/prisma.js";
import { getNodeStaleAfterSeconds } from "../settings/platform-settings.js";

type EnrollmentTokenRecord = {
  city: string;
  countryCode: string;
  countryName: string;
  createdAt: string;
  expiresAt: string;
  id: string;
  label: string;
  redeemedAt?: string;
  tokenHash: string;
  tokenPreview: string;
};

type NodeRecord = {
  agentVersion: string;
  adminState: string;
  availableSlots: number;
  city: string;
  connectedClients: number;
  countryCode: string;
  countryName: string;
  cpuLoadPct: number | null;
  enrolledAt: string;
  engine: "wireguard";
  hostname: string;
  id: string;
  handshakeAgeSeconds: number | null;
  lastSeenAt: string;
  latencyMs: number | null;
  listenPort: number;
  memoryUsedPct: number | null;
  nodeTokenHash: string;
  packetLossPct: number | null;
  publicIp: string;
  rxMbps: number | null;
  status: "online" | "stale";
  txMbps: number | null;
  wireguardPublicKey: string | null;
};

type IssueEnrollmentTokenInput = {
  city: string;
  countryCode: string;
  countryName: string;
  expiresInHours: number;
  label: string;
};

type RegisterNodeInput = {
  availableSlots: number;
  city: string;
  countryCode: string;
  countryName: string;
  engine: "wireguard";
  engineVersion: string;
  enrollmentToken: string;
  hostname: string;
  listenPort: number;
  machineFingerprint?: string | undefined;
  publicIp: string;
  wireguardPublicKey?: string | undefined;
};

type HeartbeatInput = {
  availableSlots: number;
  connectedClients: number;
  cpuLoadPct?: number | undefined;
  handshakeAgeSeconds?: number | undefined;
  latencyMs?: number | undefined;
  memoryUsedPct?: number | undefined;
  nodeId: string;
  nodeToken: string;
  packetLossPct?: number | undefined;
  publicIp?: string | undefined;
  rxMbps?: number | undefined;
  txMbps?: number | undefined;
};

function hashSecret(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function hashesMatch(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

function createOpaqueToken() {
  return randomBytes(24).toString("base64url");
}

function redactToken(token: string) {
  return `${token.slice(0, 6)}...${token.slice(-4)}`;
}

function toNodeRecord(
  node: {
    adminState: string;
    agentVersion: string;
    availableSlots: number;
    city: string;
    connectedClients: number;
    countryCode: string;
    countryName: string;
    cpuLoadPct: number | null;
    enrolledAt: Date;
    engine: string;
    hostname: string;
    id: string;
    handshakeAgeSeconds: number | null;
    lastSeenAt: Date;
    latencyMs: number | null;
    listenPort: number;
    memoryUsedPct: number | null;
    packetLossPct: number | null;
    publicIp: string;
    rxMbps: number | null;
    txMbps: number | null;
    wireguardPublicKey: string | null;
  },
  staleAfterMs = env.NODE_STALE_AFTER_SECONDS * 1000,
): NodeRecord {
  return {
    agentVersion: node.agentVersion,
    adminState: node.adminState,
    availableSlots: node.availableSlots,
    city: node.city,
    connectedClients: node.connectedClients,
    countryCode: node.countryCode,
    countryName: node.countryName,
    cpuLoadPct: node.cpuLoadPct,
    enrolledAt: node.enrolledAt.toISOString(),
    engine: node.engine as "wireguard",
    hostname: node.hostname,
    id: node.id,
    handshakeAgeSeconds: node.handshakeAgeSeconds,
    lastSeenAt: node.lastSeenAt.toISOString(),
    latencyMs: node.latencyMs,
    listenPort: node.listenPort,
    memoryUsedPct: node.memoryUsedPct,
    nodeTokenHash: "",
    packetLossPct: node.packetLossPct,
    publicIp: node.publicIp,
    rxMbps: node.rxMbps,
    status: Date.now() - node.lastSeenAt.getTime() > staleAfterMs ? "stale" : "online",
    txMbps: node.txMbps,
    wireguardPublicKey: node.wireguardPublicKey,
  };
}

export async function listNodes() {
  const nodes = await prisma.vpnNode.findMany({
    orderBy: [{ countryName: "asc" }, { city: "asc" }, { enrolledAt: "asc" }],
  });
  const staleAfterMs = (await getNodeStaleAfterSeconds()) * 1000;

  return nodes.map((node) => {
    const mapped = toNodeRecord(node, staleAfterMs);

    return {
      agentVersion: mapped.agentVersion,
      adminState: mapped.adminState,
      availableSlots: mapped.availableSlots,
      city: mapped.city,
      connectedClients: mapped.connectedClients,
      countryCode: mapped.countryCode,
      countryName: mapped.countryName,
      cpuLoadPct: mapped.cpuLoadPct,
      enrolledAt: mapped.enrolledAt,
      engine: mapped.engine,
      hostname: mapped.hostname,
      id: mapped.id,
      handshakeAgeSeconds: mapped.handshakeAgeSeconds,
      lastSeenAt: mapped.lastSeenAt,
      latencyMs: mapped.latencyMs,
      listenPort: mapped.listenPort,
      memoryUsedPct: mapped.memoryUsedPct,
      packetLossPct: mapped.packetLossPct,
      publicIp: mapped.publicIp,
      rxMbps: mapped.rxMbps,
      status: mapped.status,
      txMbps: mapped.txMbps,
      wireguardPublicKey: mapped.wireguardPublicKey,
    };
  });
}

export async function listEnrollmentTokens() {
  const tokens = await prisma.nodeEnrollmentToken.findMany({
    orderBy: { createdAt: "desc" },
  });

  return tokens.map((token) => ({
    city: token.city,
    countryCode: token.countryCode,
    countryName: token.countryName,
    createdAt: token.createdAt.toISOString(),
    expiresAt: token.expiresAt.toISOString(),
    id: token.id,
    label: token.label,
    redeemedAt: token.redeemedAt?.toISOString(),
    tokenPreview: token.tokenPreview,
  }));
}

export async function issueEnrollmentToken(input: IssueEnrollmentTokenInput) {
  const token = createOpaqueToken();
  const now = new Date();
  const record = await prisma.nodeEnrollmentToken.create({
    data: {
      city: input.city,
      countryCode: input.countryCode,
      countryName: input.countryName,
      expiresAt: new Date(now.getTime() + input.expiresInHours * 60 * 60 * 1000),
      label: input.label,
      tokenHash: hashSecret(token),
      tokenPreview: redactToken(token),
    },
  });

  return {
    city: input.city,
    countryCode: input.countryCode,
    countryName: input.countryName,
    expiresAt: record.expiresAt.toISOString(),
    id: record.id,
    label: input.label,
    token,
    tokenPreview: redactToken(token),
  };
}

export async function registerNode(input: RegisterNodeInput) {
  const tokenHash = hashSecret(input.enrollmentToken);
  return prisma.$transaction(async (tx) => {
    const enrollment = await tx.nodeEnrollmentToken.findUnique({
      where: { tokenHash },
    });

    if (!enrollment) {
      throw new Error("Invalid enrollment token.");
    }

    if (enrollment.redeemedAt) {
      throw new Error("Enrollment token already used.");
    }

    if (enrollment.expiresAt.getTime() < Date.now()) {
      throw new Error("Enrollment token expired.");
    }

    const nodeToken = createOpaqueToken();
    const timestamp = new Date();
    const nodeId = `node_${input.countryCode.toLowerCase()}_${randomUUID().slice(0, 8)}`;
    const node = await tx.vpnNode.create({
      data: {
        agentVersion: input.engineVersion,
        availableSlots: input.availableSlots,
        city: input.city,
        connectedClients: 0,
        countryCode: input.countryCode,
        countryName: input.countryName,
        enrolledAt: timestamp,
        engine: input.engine,
        hostname: input.hostname,
        id: nodeId,
        lastSeenAt: timestamp,
        listenPort: input.listenPort,
        machineFingerprint: input.machineFingerprint ?? null,
        nodeTokenHash: hashSecret(nodeToken),
        publicIp: input.publicIp,
        wireguardPublicKey: input.wireguardPublicKey ?? null,
      },
    });

    await tx.nodeEnrollmentToken.update({
      where: { id: enrollment.id },
      data: { redeemedAt: timestamp },
    });

    const mapped = toNodeRecord(node);

    return {
      agentVersion: mapped.agentVersion,
      adminState: mapped.adminState,
      availableSlots: mapped.availableSlots,
      city: mapped.city,
      connectedClients: mapped.connectedClients,
      countryCode: mapped.countryCode,
      countryName: mapped.countryName,
      cpuLoadPct: mapped.cpuLoadPct,
      enrolledAt: mapped.enrolledAt,
      engine: mapped.engine,
      hostname: mapped.hostname,
      id: mapped.id,
      handshakeAgeSeconds: mapped.handshakeAgeSeconds,
      lastSeenAt: mapped.lastSeenAt,
      nodeToken,
      latencyMs: mapped.latencyMs,
      listenPort: mapped.listenPort,
      memoryUsedPct: mapped.memoryUsedPct,
      packetLossPct: mapped.packetLossPct,
      publicIp: mapped.publicIp,
      rxMbps: mapped.rxMbps,
      status: mapped.status,
      txMbps: mapped.txMbps,
      wireguardPublicKey: mapped.wireguardPublicKey,
    };
  });
}

export async function authenticateNode(input: { nodeId: string; nodeToken: string }) {
  const node = await prisma.vpnNode.findUnique({
    where: { id: input.nodeId },
  });

  if (!node) {
    throw new Error("Unknown node.");
  }

  if (!hashesMatch(node.nodeTokenHash, hashSecret(input.nodeToken))) {
    throw new Error("Invalid node token.");
  }

  return node;
}

export async function heartbeatNode(input: HeartbeatInput) {
  const node = await authenticateNode({ nodeId: input.nodeId, nodeToken: input.nodeToken });

  const updatedNode = await prisma.vpnNode.update({
    where: { id: node.id },
    data: {
      availableSlots: input.availableSlots,
      connectedClients: input.connectedClients,
      ...(input.cpuLoadPct !== undefined ? { cpuLoadPct: input.cpuLoadPct } : {}),
      ...(input.handshakeAgeSeconds !== undefined
        ? { handshakeAgeSeconds: input.handshakeAgeSeconds }
        : {}),
      lastSeenAt: new Date(),
      ...(input.latencyMs !== undefined ? { latencyMs: input.latencyMs } : {}),
      ...(input.memoryUsedPct !== undefined ? { memoryUsedPct: input.memoryUsedPct } : {}),
      ...(input.packetLossPct !== undefined ? { packetLossPct: input.packetLossPct } : {}),
      publicIp: input.publicIp ?? node.publicIp,
      ...(input.rxMbps !== undefined ? { rxMbps: input.rxMbps } : {}),
      ...(input.txMbps !== undefined ? { txMbps: input.txMbps } : {}),
    },
  });
  const mapped = toNodeRecord(updatedNode);

  return {
    agentVersion: mapped.agentVersion,
    adminState: mapped.adminState,
    availableSlots: mapped.availableSlots,
    city: mapped.city,
    connectedClients: mapped.connectedClients,
    countryCode: mapped.countryCode,
    countryName: mapped.countryName,
    cpuLoadPct: mapped.cpuLoadPct,
    enrolledAt: mapped.enrolledAt,
    engine: mapped.engine,
    hostname: mapped.hostname,
    id: mapped.id,
    handshakeAgeSeconds: mapped.handshakeAgeSeconds,
    lastSeenAt: mapped.lastSeenAt,
    latencyMs: mapped.latencyMs,
    listenPort: mapped.listenPort,
    memoryUsedPct: mapped.memoryUsedPct,
    packetLossPct: mapped.packetLossPct,
    publicIp: mapped.publicIp,
    rxMbps: mapped.rxMbps,
    status: mapped.status,
    txMbps: mapped.txMbps,
    wireguardPublicKey: mapped.wireguardPublicKey,
  };
}
