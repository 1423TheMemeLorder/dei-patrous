import type { FastifyPluginAsync } from "fastify";

import { prisma } from "../../lib/prisma.js";

export const registerClientRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => {
    const clients = await prisma.client.findMany({
      orderBy: { joinedAt: "desc" },
    });
    return { clients };
  });
};
