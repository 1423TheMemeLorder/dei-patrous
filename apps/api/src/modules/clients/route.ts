import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { logActivityEvent } from "../activity/log-event.js";
import { nextGraceAccessDate, reconcileExpiredClientAccess } from "../billing/lifecycle.js";
import { prisma } from "../../lib/prisma.js";

const clientParamsSchema = z.object({
  clientId: z.string().min(1),
});

const clientActionSchema = z.object({
  action: z.enum(["suspend", "reactivate", "set-plan"]),
  plan: z.enum(["free", "pro", "enterprise"]).optional(),
});

export const registerClientRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => {
    await reconcileExpiredClientAccess(prisma);

    const clients = await prisma.client.findMany({
      orderBy: { joinedAt: "desc" },
    });
    return { clients };
  });

  app.post("/:clientId/actions", async (request, reply) => {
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
};
