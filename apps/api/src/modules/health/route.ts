import type { FastifyPluginAsync } from "fastify";

export const registerHealthRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => ({
    service: "dei-patrous-api",
    status: "ok",
    timestamp: new Date().toISOString(),
  }));
};
