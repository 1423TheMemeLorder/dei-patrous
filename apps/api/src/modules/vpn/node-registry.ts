import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";

import { env } from "../../lib/env.js";
import { prisma } from "../../lib/prisma.js";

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
  availableSlots: number;
  city: string;
  connectedClients: number;
  countryCode: string;
  countryName: string;
  enrolledAt: string;
  engine: "wireguard";
  hostname: string;
  id: string;
  lastSeenAt: string;
  nodeTokenHash: string;
  publicIp: string;
  status: "online" | "stale";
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
  machineFingerprint?: string | undefined;
  publicIp: string;
};

type HeartbeatInput = {
  availableSlots: number;
  connectedClients: number;
  nodeId: string;
  nodeToken: string;
  publicIp?: string | undefined;
};

const staleAfterMs = env.NODE_STALE_AFTER_SECONDS * 1000;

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

function toNodeRecord(node: {
  agentVersion: string;
  availableSlots: number;
  city: string;
  connectedClients: number;
  countryCode: string;
  countryName: string;
  enrolledAt: Date;
  engine: string;
  hostname: string;
  id: string;
  lastSeenAt: Date;
  publicIp: string;
}): NodeRecord {
  return {
    agentVersion: node.agentVersion,
    availableSlots: node.availableSlots,
    city: node.city,
    connectedClients: node.connectedClients,
    countryCode: node.countryCode,
    countryName: node.countryName,
    enrolledAt: node.enrolledAt.toISOString(),
    engine: node.engine as "wireguard",
    hostname: node.hostname,
    id: node.id,
    lastSeenAt: node.lastSeenAt.toISOString(),
    nodeTokenHash: "",
    publicIp: node.publicIp,
    status: Date.now() - node.lastSeenAt.getTime() > staleAfterMs ? "stale" : "online",
  };
}

export async function listNodes() {
  const nodes = await prisma.vpnNode.findMany({
    orderBy: [{ countryName: "asc" }, { city: "asc" }, { enrolledAt: "asc" }],
  });

  return nodes.map((node) => {
    const mapped = toNodeRecord(node);

    return {
      agentVersion: mapped.agentVersion,
      availableSlots: mapped.availableSlots,
      city: mapped.city,
      connectedClients: mapped.connectedClients,
      countryCode: mapped.countryCode,
      countryName: mapped.countryName,
      enrolledAt: mapped.enrolledAt,
      engine: mapped.engine,
      hostname: mapped.hostname,
      id: mapped.id,
      lastSeenAt: mapped.lastSeenAt,
      publicIp: mapped.publicIp,
      status: mapped.status,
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
        machineFingerprint: input.machineFingerprint ?? null,
        nodeTokenHash: hashSecret(nodeToken),
        publicIp: input.publicIp,
      },
    });

    await tx.nodeEnrollmentToken.update({
      where: { id: enrollment.id },
      data: { redeemedAt: timestamp },
    });

    const mapped = toNodeRecord(node);

    return {
      agentVersion: mapped.agentVersion,
      availableSlots: mapped.availableSlots,
      city: mapped.city,
      connectedClients: mapped.connectedClients,
      countryCode: mapped.countryCode,
      countryName: mapped.countryName,
      enrolledAt: mapped.enrolledAt,
      engine: mapped.engine,
      hostname: mapped.hostname,
      id: mapped.id,
      lastSeenAt: mapped.lastSeenAt,
      nodeToken,
      publicIp: mapped.publicIp,
      status: mapped.status,
    };
  });
}

export async function heartbeatNode(input: HeartbeatInput) {
  const node = await prisma.vpnNode.findUnique({
    where: { id: input.nodeId },
  });

  if (!node) {
    throw new Error("Unknown node.");
  }

  if (!hashesMatch(node.nodeTokenHash, hashSecret(input.nodeToken))) {
    throw new Error("Invalid node token.");
  }

  const updatedNode = await prisma.vpnNode.update({
    where: { id: node.id },
    data: {
      availableSlots: input.availableSlots,
      connectedClients: input.connectedClients,
      lastSeenAt: new Date(),
      publicIp: input.publicIp ?? node.publicIp,
    },
  });
  const mapped = toNodeRecord(updatedNode);

  return {
    agentVersion: mapped.agentVersion,
    availableSlots: mapped.availableSlots,
    city: mapped.city,
    connectedClients: mapped.connectedClients,
    countryCode: mapped.countryCode,
    countryName: mapped.countryName,
    enrolledAt: mapped.enrolledAt,
    engine: mapped.engine,
    hostname: mapped.hostname,
    id: mapped.id,
    lastSeenAt: mapped.lastSeenAt,
    publicIp: mapped.publicIp,
    status: mapped.status,
  };
}
