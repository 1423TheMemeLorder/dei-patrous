import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { logActivityEvent } from "../activity/log-event.js";
import { AuthError, requireRole } from "../auth/session.js";
import { issueClientDevice, listClientDevices, revokeClientDevice, syncClientDeviceEntitlements, getPlanDeviceLimit } from "./device-service.js";
import { nextGraceAccessDate, reconcileExpiredClientAccess } from "../billing/lifecycle.js";
import { prisma } from "../../lib/prisma.js";

const clientParamsSchema = z.object({
  clientId: z.string().min(1),
});

const clientActionSchema = z.object({
  action: z.enum(["suspend", "reactivate", "set-plan"]),
  plan: z.enum(["free", "pro", "enterprise"]).optional(),
});

const issueDeviceSchema = z.object({
  name: z.string().min(2).max(80),
  platform: z.enum(["android", "ios", "linux", "macos", "router", "windows"]),
});

const meDeviceParamsSchema = z.object({
  deviceId: z.string().min(1),
});

const meDeviceActionSchema = z.object({
  action: z.enum(["revoke"]),
});

export const registerClientRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    await reconcileExpiredClientAccess(prisma);

    const clients = await prisma.client.findMany({
      orderBy: { joinedAt: "desc" },
    });
    return { clients };
  });

  app.post("/:clientId/actions", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const { clientId } = clientParamsSchema.parse(request.params);
    const payload = clientActionSchema.parse(request.body);

    const client = await prisma.client.findUnique({ where: { id: clientId } });

    if (!client) {
      reply.code(404);
      return { error: "Client not found." };
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (payload.action === "suspend") {
        const suspended = await tx.client.update({
          where: { id: client.id },
          data: { status: "suspended" },
        });
        await syncClientDeviceEntitlements(tx, client.id, false);

        await logActivityEvent(tx, {
          clientEmail: suspended.email,
          message: `Client ${suspended.email} was suspended by an operator`,
          severity: "warn",
          type: "admin",
        });

        return suspended;
      }

      if (payload.action === "reactivate") {
        const reactivated = await tx.client.update({
          where: { id: client.id },
          data: {
            accessEndsAt: nextGraceAccessDate(client.plan, client.accessEndsAt),
            status: "active",
          },
        });
        await syncClientDeviceEntitlements(tx, client.id, true);

        await logActivityEvent(tx, {
          clientEmail: reactivated.email,
          message: `Client ${reactivated.email} was reactivated by an operator`,
          severity: "info",
          type: "admin",
        });

        return reactivated;
      }

      if (!payload.plan) {
        throw new Error("Plan is required for set-plan actions.");
      }

      const updatedClient = await tx.client.update({
        where: { id: client.id },
        data: {
          accessEndsAt: payload.plan === "free" ? null : nextGraceAccessDate(payload.plan, client.accessEndsAt),
          plan: payload.plan,
          status: payload.plan === "free" ? "active" : client.status,
        },
      });
      await syncClientDeviceEntitlements(tx, client.id, payload.plan !== "free" ? client.status === "active" : true);

      await logActivityEvent(tx, {
        clientEmail: updatedClient.email,
        message: `Client ${updatedClient.email} moved to the ${payload.plan} plan`,
        severity: "info",
        type: "admin",
      });

      return updatedClient;
    });

    return { client: updated };
  });

  app.get("/me", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      await reconcileExpiredClientAccess(prisma);

      const clientId = session.account.clientId;
      if (!clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      const client = await prisma.client.findUnique({ where: { id: clientId } });
      if (!client) {
        reply.code(404);
        return { error: "Client not found." };
      }

      return {
        client: {
          accessEndsAt: client.accessEndsAt?.toISOString() ?? null,
          devices: client.devices,
          email: client.email,
          id: client.id,
          name: client.name,
          plan: client.plan,
          region: client.region,
          status: client.status,
        },
        deviceLimit: getPlanDeviceLimit(client.plan),
      };
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }
  });

  app.get("/me/devices", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      if (!session.account.clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      return {
        devices: await listClientDevices(prisma, session.account.clientId),
      };
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }
  });

  app.post("/me/devices/issue", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      const payload = issueDeviceSchema.parse(request.body);
      const clientId = session.account.clientId;

      if (!clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      await reconcileExpiredClientAccess(prisma);

      const client = await prisma.client.findUnique({
        where: { id: clientId },
        select: {
          accessEndsAt: true,
          devices: true,
          email: true,
          id: true,
          name: true,
          plan: true,
          region: true,
          status: true,
        },
      });

      if (!client) {
        reply.code(404);
        return { error: "Client not found." };
      }

      const issued = await prisma.$transaction((tx) =>
        issueClientDevice(tx, {
          accountId: session.account.id,
          client,
          deviceName: payload.name,
          platform: payload.platform,
        }),
      );

      await logActivityEvent(prisma, {
        clientEmail: client.email,
        message: `New VPN device ${payload.name} was issued for ${client.email}`,
        severity: "info",
        sourceIp: request.ip,
        type: "admin",
      });

      reply.header("content-disposition", `attachment; filename=\"${issued.fileName}\"`);
      reply.header("content-type", "text/plain; charset=utf-8");
      reply.header("x-device-id", issued.device.id);

      return issued.config;
    } catch (error) {
      if (error instanceof AuthError) {
        reply.code(error.statusCode);
        return { error: error.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Device issuance failed." };
    }
  });

  app.post("/me/devices/:deviceId/actions", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      const { deviceId } = meDeviceParamsSchema.parse(request.params);
      const payload = meDeviceActionSchema.parse(request.body);

      if (!session.account.clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      if (payload.action !== "revoke") {
        reply.code(400);
        return { error: "Unsupported device action." };
      }

      const revoked = await prisma.$transaction((tx) =>
        revokeClientDevice(tx, {
          clientId: session.account.clientId!,
          deviceId,
        }),
      );

      await logActivityEvent(prisma, {
        clientEmail: session.account.client?.email ?? null,
        message: `VPN device ${revoked.name} was revoked by ${session.account.email}`,
        severity: "warn",
        sourceIp: request.ip,
        type: "admin",
      });

      return { ok: true };
    } catch (error) {
      if (error instanceof AuthError) {
        reply.code(error.statusCode);
        return { error: error.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Device action failed." };
    }
  });
};
