import type { FastifyPluginAsync } from "fastify";

export const registerAuthRoutes: FastifyPluginAsync = async (app) => {
  app.post("/sign-in", async () => ({
    message: "Attach your auth provider here before issuing sessions or VPN credentials.",
  }));
};
