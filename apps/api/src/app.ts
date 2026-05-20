import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import Fastify from "fastify";

import { env } from "./lib/env.js";
import { registerActivityRoutes } from "./modules/activity/route.js";
import { registerAuthRoutes } from "./modules/auth/route.js";
import { registerBillingRoutes } from "./modules/billing/route.js";
import { registerClientRoutes } from "./modules/clients/route.js";
import { registerHealthRoutes } from "./modules/health/route.js";
import { registerIpPoolRoutes } from "./modules/ip-pools/route.js";
import { registerSettingsRoutes } from "./modules/settings/route.js";
import { registerVpnRoutes } from "./modules/vpn/route.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: env.APP_ORIGIN,
    credentials: true,
  });
  await app.register(sensible);

  await app.register(registerHealthRoutes, { prefix: "/health" });
  await app.register(registerAuthRoutes, { prefix: "/auth" });
  await app.register(registerClientRoutes, { prefix: "/clients" });
  await app.register(registerBillingRoutes, { prefix: "/billing" });
  await app.register(registerVpnRoutes, { prefix: "/vpn" });
  await app.register(registerActivityRoutes, { prefix: "/activity" });
  await app.register(registerIpPoolRoutes, { prefix: "/ip-pools" });
  await app.register(registerSettingsRoutes, { prefix: "/settings" });

  return app;
}
