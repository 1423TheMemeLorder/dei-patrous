import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { env } from "../../lib/env.js";
import { buildInstallerScript } from "./install-script.js";
import { readNodeAgentBundle } from "./node-agent-bundle.js";
import {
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
  machineFingerprint: z.string().min(16).max(128).optional(),
  publicIp: z.string().ip(),
});

const heartbeatSchema = z.object({
  availableSlots: z.coerce.number().int().nonnegative(),
  connectedClients: z.coerce.number().int().nonnegative(),
  nodeId: z.string().min(1),
  nodeToken: z.string().min(20),
  publicIp: z.string().ip().optional(),
});

const installerRequestSchema = z.object({
  city: z.string().min(2).max(120),
  countryCode: z.string().trim().toUpperCase().length(2),
  countryName: z.string().min(2).max(120),
  expiresInHours: z.coerce.number().int().positive().max(168).default(24),
  label: z.string().min(2).max(120),
});

export const registerVpnRoutes: FastifyPluginAsync = async (app) => {
  app.get("/nodes", async () => ({ nodes: await listNodes() }));

  app.get("/enrollment-tokens", async () => ({ tokens: await listEnrollmentTokens() }));

  app.get("/node-agent/bundle", async (request, reply) => {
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
            nodeId: payload.nodeId,
            nodeToken: payload.nodeToken,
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
};
