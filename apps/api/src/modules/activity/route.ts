import type { FastifyPluginAsync } from "fastify";

import { prisma } from "../../lib/prisma.js";

export const registerActivityRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => {
    const events = await prisma.activityEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return { events };
  });
};
