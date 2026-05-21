import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { type AuthError, requireRole } from "../auth/session.js";

const poolParamsSchema = z.object({
  poolId: z.string().min(1),
});

const poolActionSchema = z.object({
  action: z.enum(["activate", "reserve", "exhaust"]),
});

export const registerIpPoolRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const pools = await prisma.ipPool.findMany({
      orderBy: [{ countryCode: "asc" }, { name: "asc" }],
    });
    return { pools };
  });

  app.post("/:poolId/actions", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const { poolId } = poolParamsSchema.parse(request.params);
    const payload = poolActionSchema.parse(request.body);

    const pool = await prisma.ipPool.findUnique({ where: { id: poolId } });

    if (!pool) {
      reply.code(404);
      return { error: "IP pool not found." };
    }

    const nextStatus =
      payload.action === "activate"
        ? "active"
        : payload.action === "reserve"
          ? "reserved"
          : "exhausted";

    const updatedPool = await prisma.$transaction(async (tx) => {
      const updated = await tx.ipPool.update({
        where: { id: pool.id },
        data: { status: nextStatus },
      });

      await logActivityEvent(tx, {
        message: `IP pool ${updated.name} was marked ${nextStatus}`,
        severity: nextStatus === "exhausted" ? "warn" : "info",
        sourceIp: updated.gateway,
        type: "admin",
      });

      return updated;
    });

    return { pool: updatedPool };
  });
};
