import type { FastifyPluginAsync } from "fastify";

import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { AuthError, requireRole } from "../auth/session.js";
import {
  readPlatformSettings,
  settingsPatchSchema,
  updatePlatformSettings,
} from "./platform-settings.js";

export const registerSettingsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/public", async () => {
    const settings = await readPlatformSettings();
    return {
      settings: {
        loginPageAsLandingPage: settings.loginPageAsLandingPage,
        providerName: settings.providerName,
        publicLandingPageEnabled: settings.publicLandingPageEnabled,
      },
    };
  });

  app.get("/", async (request, reply) => {
    try {
      await requireRole(request, "admin");
      return { settings: await readPlatformSettings() };
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode ?? 500);
      return { error: authError.message };
    }
  });

  app.patch("/", async (request, reply) => {
    try {
      const session = await requireRole(request, "admin");
      const patch = settingsPatchSchema.parse(request.body);
      const settings = await updatePlatformSettings(patch);

      await logActivityEvent(prisma, {
        message: `${session.account.email} updated provider settings`,
        severity: "info",
        sourceIp: request.ip,
        type: "admin",
      });

      return { settings };
    } catch (error) {
      if (error instanceof AuthError) {
        reply.code(error.statusCode);
        return { error: error.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Settings update failed." };
    }
  });

  app.post("/sessions/revoke-customers", async (request, reply) => {
    try {
      const session = await requireRole(request, "admin");
      const result = await prisma.authSession.deleteMany({
        where: { role: "customer" },
      });

      await logActivityEvent(prisma, {
        message: `${session.account.email} revoked ${result.count} customer sessions`,
        severity: result.count > 0 ? "warn" : "info",
        sourceIp: request.ip,
        type: "admin",
      });

      return { ok: true, revoked: result.count };
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode ?? 500);
      return { error: authError.message };
    }
  });
};
