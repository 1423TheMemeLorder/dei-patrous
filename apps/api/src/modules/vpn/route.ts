import type { Prisma } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { env } from "../../lib/env.js";
import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { AuthError, requireRole } from "../auth/session.js";
import { listDesiredPeersForNode } from "../clients/device-service.js";
import { buildInstallerScript } from "./install-script.js";
import { readNodeAgentBundle } from "./node-agent-bundle.js";
import {
  authenticateNode,
  heartbeatNode,
  issueEnrollmentToken,
  listEnrollmentTokens,
  listNodes,
  registerNode,
} from "./node-registry.js";

const enrollmentRequestSchema = z.object({
  city: z.string().min(2).max(120),
  countryCode: z.string().trim().toUpperCase().length(2),
  countryName: z.string().min(2).max(120),
  expiresInHours: z.coerce.number().int().positive().max(168).default(24),
  label: z.string().min(2).max(120),
});

const agentRegisterSchema = z.object({
  availableSlots: z.coerce.number().int().nonnegative().default(200),
  city: z.string().min(2).max(120),
  countryCode: z.string().trim().toUpperCase().length(2),
  countryName: z.string().min(2).max(120),
  engine: z.enum(["wireguard"]).default("wireguard"),
  engineVersion: z.string().min(1).max(120).default("unknown"),
  enrollmentToken: z.string().min(20),
  hostname: z.string().min(2).max(255),
  listenPort: z.coerce.number().int().positive().max(65535).default(51820),
  machineFingerprint: z.string().min(16).max(128).optional(),
  publicIp: z.string().ip(),
  wireguardPublicKey: z.string().min(32).max(80).optional(),
});

const heartbeatSchema = z.object({
  availableSlots: z.coerce.number().int().nonnegative(),
  connectedClients: z.coerce.number().int().nonnegative(),
  cpuLoadPct: z.coerce.number().min(0).max(100).optional(),
  handshakeAgeSeconds: z.coerce.number().int().nonnegative().optional(),
  latencyMs: z.coerce.number().int().nonnegative().optional(),
  memoryUsedPct: z.coerce.number().min(0).max(100).optional(),
  nodeId: z.string().min(1),
  nodeToken: z.string().min(20),
  packetLossPct: z.coerce.number().min(0).max(100).optional(),
  publicIp: z.string().ip().optional(),
  rxMbps: z.coerce.number().nonnegative().optional(),
  txMbps: z.coerce.number().nonnegative().optional(),
});

const nodeActionParamsSchema = z.object({
  nodeId: z.string().min(1),
});

const nodeActionSchema = z.object({
  action: z.enum(["activate", "maintenance", "drain", "disable"]),
});

const nodeUpdateSchema = z
  .object({
    availableSlots: z.coerce.number().int().nonnegative().max(10_000).optional(),
    city: z.string().trim().min(2).max(120).optional(),
    countryCode: z.string().trim().toUpperCase().length(2).optional(),
    countryName: z.string().trim().min(2).max(120).optional(),
    hostname: z.string().trim().min(2).max(255).optional(),
    listenPort: z.coerce.number().int().positive().max(65535).optional(),
    publicIp: z.string().ip().optional(),
  })
  .refine((value) => Object.values(value).some((entry) => entry !== undefined), {
    message: "Provide at least one node field to update.",
  });

const installerRequestSchema = z.object({
  city: z.string().min(2).max(120),
  countryCode: z.string().trim().toUpperCase().length(2),
  countryName: z.string().min(2).max(120),
  expiresInHours: z.coerce.number().int().positive().max(168).default(24),
  label: z.string().min(2).max(120),
});

const desiredPeersSchema = z.object({
  nodeId: z.string().min(1),
  nodeToken: z.string().min(20),
});

export const registerVpnRoutes: FastifyPluginAsync = async (app) => {
  app.get("/nodes", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    return { nodes: await listNodes() };
  });

  app.post("/nodes/:nodeId/actions", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const { nodeId } = nodeActionParamsSchema.parse(request.params);
    const payload = nodeActionSchema.parse(request.body);

    const existingNode = await prisma.vpnNode.findUnique({ where: { id: nodeId } });

    if (!existingNode) {
      reply.code(404);
      return { error: "Node not found." };
    }

    const adminState =
      payload.action === "activate"
        ? "active"
        : payload.action === "maintenance"
          ? "maintenance"
          : payload.action === "drain"
            ? "draining"
            : "disabled";

    const updatedNode = await prisma.$transaction(async (tx) => {
      const updated = await tx.vpnNode.update({
        where: { id: existingNode.id },
        data: { adminState },
      });

      await logActivityEvent(tx, {
        message: `Node ${updated.hostname} moved to ${adminState}`,
        nodeLabel: `${updated.countryCode.toLowerCase()}-${updated.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        severity: adminState === "disabled" ? "warn" : "info",
        sourceIp: updated.publicIp,
        type: "admin",
      });

      return updated;
    });

    return { node: updatedNode };
  });

  app.patch("/nodes/:nodeId", async (request, reply) => {
    try {
      const session = await requireRole(request, "admin");
      const { nodeId } = nodeActionParamsSchema.parse(request.params);
      const payload = nodeUpdateSchema.parse(request.body);

      const existingNode = await prisma.vpnNode.findUnique({ where: { id: nodeId } });
      if (!existingNode) {
        reply.code(404);
        return { error: "Node not found." };
      }

      const updatedNode = await prisma.$transaction(async (tx) => {
        const data: Prisma.VpnNodeUpdateInput = {};
        if (payload.availableSlots !== undefined) data.availableSlots = payload.availableSlots;
        if (payload.city !== undefined) data.city = payload.city;
        if (payload.countryCode !== undefined) data.countryCode = payload.countryCode;
        if (payload.countryName !== undefined) data.countryName = payload.countryName;
        if (payload.hostname !== undefined) data.hostname = payload.hostname;
        if (payload.listenPort !== undefined) data.listenPort = payload.listenPort;
        if (payload.publicIp !== undefined) data.publicIp = payload.publicIp;

        const updated = await tx.vpnNode.update({
          where: { id: existingNode.id },
          data,
        });

        await logActivityEvent(tx, {
          message: `${session.account.email} updated node ${updated.hostname}`,
          nodeLabel: `${updated.countryCode.toLowerCase()}-${updated.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          severity: "info",
          sourceIp: request.ip,
          type: "admin",
        });

        return updated;
      });

      return { node: updatedNode };
    } catch (error) {
      if (error instanceof AuthError) {
        reply.code(error.statusCode);
        return { error: error.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Node update failed." };
    }
  });

  app.get("/enrollment-tokens", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    return { tokens: await listEnrollmentTokens() };
  });

  app.get("/node-agent/bundle", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    try {
      const bundle = await readNodeAgentBundle();

      reply.header("cache-control", "no-store");
      reply.header("content-type", "text/javascript; charset=utf-8");

      return bundle;
    } catch {
      reply.code(503);

      return {
        error: "Node-agent bundle is not available yet. Build the workspace before downloading it.",
      };
    }
  });

  app.post("/enrollment-tokens", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const payload = enrollmentRequestSchema.parse(request.body);
    const token = await issueEnrollmentToken(payload);

    reply.code(201);

    return {
      token,
      installCommand: [
        "curl -fsSL https://your-control-plane.example/install-node-agent.sh | bash -s -- \\",
        `  --server-url ${request.protocol}://${request.hostname} \\`,
        `  --enrollment-token ${token.token} \\`,
        `  --country-code ${token.countryCode} \\`,
        `  --country-name \"${token.countryName}\" \\`,
        `  --city \"${token.city}\"`,
      ].join("\n"),
    };
  });

  app.post("/installers/script", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const payload = installerRequestSchema.parse(request.body);
    const token = await issueEnrollmentToken(payload);
    const script = buildInstallerScript({
      city: payload.city,
      controlPlaneUrl: env.CONTROL_PLANE_PUBLIC_URL,
      countryCode: payload.countryCode,
      countryName: payload.countryName,
      enrollmentToken: token.token,
    });

    reply.header("content-type", "text/x-shellscript; charset=utf-8");
    reply.header(
      "content-disposition",
      `attachment; filename="dei-patrous-node-${payload.countryCode.toLowerCase()}-${payload.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.sh"`,
    );

    return script;
  });

  app.post("/agents/register", async (request, reply) => {
    try {
      const payload = agentRegisterSchema.parse(request.body);
      const node = await registerNode(payload);

      reply.code(201);

      return {
        node,
        heartbeatIntervalSeconds: 30,
        message: "Node enrolled successfully. Keep the returned node token private.",
      };
    } catch (error) {
      reply.code(400);

      return {
        error: error instanceof Error ? error.message : "Node registration failed.",
      };
    }
  });

  app.post("/agents/heartbeat", async (request, reply) => {
    try {
      const payload = heartbeatSchema.parse(request.body);
      const heartbeatInput = payload.publicIp
        ? payload
        : {
            availableSlots: payload.availableSlots,
            connectedClients: payload.connectedClients,
            cpuLoadPct: payload.cpuLoadPct,
            handshakeAgeSeconds: payload.handshakeAgeSeconds,
            latencyMs: payload.latencyMs,
            memoryUsedPct: payload.memoryUsedPct,
            nodeId: payload.nodeId,
            nodeToken: payload.nodeToken,
            packetLossPct: payload.packetLossPct,
            rxMbps: payload.rxMbps,
            txMbps: payload.txMbps,
          };

      return {
        node: await heartbeatNode(heartbeatInput),
        ok: true,
      };
    } catch (error) {
      reply.code(400);

      return {
        error: error instanceof Error ? error.message : "Heartbeat failed.",
      };
    }
  });

  app.post("/agents/desired-peers", async (request, reply) => {
    try {
      const payload = desiredPeersSchema.parse(request.body);
      await authenticateNode(payload);

      return {
        peers: await listDesiredPeersForNode(prisma, payload.nodeId),
      };
    } catch (error) {
      reply.code(400);

      return {
        error: error instanceof Error ? error.message : "Peer export failed.",
      };
    }
  });
};
