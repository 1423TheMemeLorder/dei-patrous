import type { FastifyPluginAsync } from "fastify";

import { prisma } from "../../lib/prisma.js";
import { type AuthError, requireRole } from "../auth/session.js";

export const registerActivityRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const events = await prisma.activityEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return { events };
  });
};
