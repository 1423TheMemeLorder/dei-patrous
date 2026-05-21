import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { reconcileExpiredClientAccess } from "../billing/lifecycle.js";
import { hashOpaqueToken, hashPassword, verifyPassword } from "./security.js";
import {
  createSession,
  destroySession,
  getSessionFromRequest,
  serializeSession,
} from "./session.js";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const consumePasswordResetSchema = z.object({
  password: z.string().min(8),
  token: z.string().min(24),
});

const updateAccountSchema = z
  .object({
    currentPassword: z.string().min(8).optional(),
    email: z.string().email().optional(),
    name: z.string().trim().min(2).max(80).optional(),
    newPassword: z.string().min(8).optional(),
  })
  .refine(
    (value) =>
      value.email !== undefined || value.name !== undefined || value.newPassword !== undefined,
    {
      message: "Nothing to update.",
    },
  )
  .refine((value) => !value.newPassword || Boolean(value.currentPassword), {
    message: "Current password is required.",
    path: ["currentPassword"],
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

    if (
      !resetRequest ||
      resetRequest.consumedAt ||
      resetRequest.expiresAt.getTime() <= Date.now()
    ) {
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

  app.patch("/account", async (request, reply) => {
    const session = await getSessionFromRequest(request);

    if (!session) {
      reply.code(401);
      return { error: "Authentication required." };
    }

    const payload = updateAccountSchema.parse(request.body);
    const account = await prisma.account.findUnique({
      where: { id: session.account.id },
      include: { client: true },
    });

    if (!account) {
      reply.code(404);
      return { error: "Account not found." };
    }

    if (
      payload.newPassword &&
      !verifyPassword(payload.currentPassword ?? "", account.passwordHash)
    ) {
      reply.code(400);
      return { error: "Current password is incorrect." };
    }

    const nextName = payload.name?.trim();
    const nextEmail = payload.email?.trim().toLowerCase();
    const changedName = typeof nextName === "string" && nextName !== account.name;
    const changedEmail = typeof nextEmail === "string" && nextEmail !== account.email;
    const changedPassword = Boolean(payload.newPassword);

    if (!changedName && !changedEmail && !changedPassword) {
      reply.code(400);
      return { error: "No account changes detected." };
    }

    if (changedEmail) {
      const existing = await prisma.account.findUnique({ where: { email: nextEmail! } });
      if (existing && existing.id !== account.id) {
        reply.code(409);
        return { error: "That email address is already in use." };
      }
    }

    await prisma.account.update({
      where: { id: account.id },
      data: {
        ...(changedEmail ? { email: nextEmail! } : {}),
        ...(changedName ? { name: nextName } : {}),
        ...(changedPassword ? { passwordHash: hashPassword(payload.newPassword ?? "") } : {}),
      },
    });

    await logActivityEvent(prisma, {
      clientEmail: account.client?.email ?? null,
      message: `${account.email} updated ${changedPassword ? "account settings and password" : "account settings"}`,
      severity: "info",
      sourceIp: request.ip,
      type: "auth",
    });

    return {
      account: {
        email: changedEmail ? nextEmail! : account.email,
        name: changedName ? nextName : account.name,
      },
      ok: true,
    };
  });

  app.post("/account/sessions/revoke-others", async (request, reply) => {
    const session = await getSessionFromRequest(request);

    if (!session) {
      reply.code(401);
      return { error: "Authentication required." };
    }

    const result = await prisma.authSession.deleteMany({
      where: {
        accountId: session.account.id,
        id: { not: session.id },
      },
    });

    await logActivityEvent(prisma, {
      clientEmail: session.account.client?.email ?? null,
      message: `${session.account.email} revoked ${result.count} other sessions`,
      severity: result.count > 0 ? "warn" : "info",
      sourceIp: request.ip,
      type: "auth",
    });

    return { ok: true, revoked: result.count };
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
