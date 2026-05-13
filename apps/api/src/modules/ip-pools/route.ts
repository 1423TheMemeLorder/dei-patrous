import type { FastifyPluginAsync } from "fastify";

import { prisma } from "../../lib/prisma.js";

export const registerIpPoolRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => {
    const pools = await prisma.ipPool.findMany({
      orderBy: [{ countryCode: "asc" }, { name: "asc" }],
    });
    return { pools };
  });
};
