import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { reconcileExpiredClientAccess } from "../billing/lifecycle.js";
import { createSession, destroySession, getSessionFromRequest, serializeSession } from "./session.js";
import { verifyPassword } from "./security.js";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const registerAuthRoutes: FastifyPluginAsync = async (app) => {
  app.get("/session", async (request, reply) => {
    const session = await getSessionFromRequest(request);

    if (!session) {
      reply.code(401);
      return { error: "Authentication required." };
    }

    await reconcileExpiredClientAccess(prisma);

    return {
      session: serializeSession(session),
    };
  });

  app.post("/sign-in", async (request, reply) => {
    const payload = signInSchema.parse(request.body);
    const email = payload.email.trim().toLowerCase();

    await reconcileExpiredClientAccess(prisma);

    const account = await prisma.account.findUnique({
      where: { email },
      include: {
        client: true,
      },
    });

    if (!account || !verifyPassword(payload.password, account.passwordHash)) {
      reply.code(401);
      return { error: "Invalid email or password." };
    }

    const created = await createSession(account.id, account.role as "admin" | "customer");
    const session = await getSessionFromRequest({
      headers: { authorization: `Bearer ${created.token}` },
    } as typeof request);

    if (!session) {
      reply.code(500);
      return { error: "Session creation failed." };
    }

    await logActivityEvent(prisma, {
      clientEmail: account.client?.email ?? null,
      message: `${account.email} signed in to the control plane`,
      severity: "info",
      sourceIp: request.ip,
      type: "auth",
    });

    return {
      session: serializeSession(session),
      token: created.token,
    };
  });

  app.post("/sign-out", async (request) => {
    const session = await getSessionFromRequest(request);
    const authHeader = request.headers.authorization;
    const bearer = Array.isArray(authHeader) ? authHeader[0] : authHeader;
    const token = bearer?.startsWith("Bearer ") ? bearer.slice(7).trim() : undefined;

    if (token) {
      await destroySession(token);
    }

    if (session) {
      await logActivityEvent(prisma, {
        clientEmail: session.account.client?.email ?? null,
        message: `${session.account.email} signed out`,
        severity: "info",
        sourceIp: request.ip,
        type: "auth",
      });
    }

    return { ok: true };
  });
};
