import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { reconcileExpiredClientAccess } from "../billing/lifecycle.js";
import { createSession, destroySession, getSessionFromRequest, serializeSession } from "./session.js";
import { hashOpaqueToken, hashPassword, verifyPassword } from "./security.js";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const consumePasswordResetSchema = z.object({
  password: z.string().min(8),
  token: z.string().min(24),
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

  app.post("/password-reset/consume", async (request, reply) => {
    const payload = consumePasswordResetSchema.parse(request.body);
    const resetRequest = await prisma.passwordResetRequest.findUnique({
      where: { tokenHash: hashOpaqueToken(payload.token) },
      include: {
        account: {
          include: {
            client: true,
          },
        },
      },
    });

    if (!resetRequest || resetRequest.consumedAt || resetRequest.expiresAt.getTime() <= Date.now()) {
      reply.code(400);
      return { error: "This password reset link is invalid or expired." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.account.update({
        where: { id: resetRequest.accountId },
        data: { passwordHash: hashPassword(payload.password) },
      });

      await tx.passwordResetRequest.update({
        where: { id: resetRequest.id },
        data: { consumedAt: new Date() },
      });

      await tx.authSession.deleteMany({
        where: { accountId: resetRequest.accountId },
      });

      await logActivityEvent(tx, {
        clientEmail: resetRequest.account.client?.email ?? null,
        message: `${resetRequest.account.email} completed a password reset`,
        severity: "info",
        sourceIp: request.ip,
        type: "auth",
      });
    });

    return { ok: true, message: "Password updated. You can sign in with the new password now." };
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
