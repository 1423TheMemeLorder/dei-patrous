import type { FastifyPluginAsync } from "fastify";

const clients = [
  { id: "cli_001", email: "alice@example.com", status: "active", region: "Frankfurt" },
  { id: "cli_002", email: "bob@example.com", status: "pending_payment", region: "Toronto" },
];

export const registerClientRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => ({ clients }));
};
