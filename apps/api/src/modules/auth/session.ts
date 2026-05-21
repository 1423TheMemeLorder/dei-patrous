import type { FastifyRequest } from "fastify";

import { env } from "../../lib/env.js";
import { prisma } from "../../lib/prisma.js";
import { createOpaqueToken, hashOpaqueToken } from "./security.js";

export type SessionRole = "admin" | "customer";

export class AuthError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export type SessionContext = Awaited<ReturnType<typeof getSessionByToken>>;

function readSessionTokenFromRequest(request: FastifyRequest) {
  const authHeader = request.headers.authorization;
  const headerValue = Array.isArray(authHeader) ? authHeader[0] : authHeader;

  if (headerValue?.startsWith("Bearer ")) {
    return headerValue.slice(7).trim();
  }

  const sessionHeader = request.headers["x-session-token"];
  return Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader;
}

export async function createSession(accountId: string, role: SessionRole) {
  const token = createOpaqueToken(32);
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3_600_000);

  await prisma.authSession.create({
    data: {
      accountId,
      expiresAt,
      role,
      tokenHash: hashOpaqueToken(token),
    },
  });

  await prisma.account.update({
    where: { id: accountId },
    data: { lastSignedInAt: new Date() },
  });

  return { expiresAt, token };
}

export async function destroySession(token: string) {
  await prisma.authSession.deleteMany({
    where: { tokenHash: hashOpaqueToken(token) },
  });
}

export async function getSessionByToken(token: string | null | undefined) {
  if (!token) {
    return null;
  }

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: hashOpaqueToken(token) },
    select: {
      account: {
        select: {
          client: {
            select: {
              accessEndsAt: true,
              devices: true,
              email: true,
              id: true,
              name: true,
              plan: true,
              region: true,
              status: true,
            },
          },
          clientId: true,
          email: true,
          id: true,
          name: true,
          role: true,
        },
      },
      createdAt: true,
      expiresAt: true,
      id: true,
      role: true,
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.authSession.delete({ where: { id: session.id } });
    return null;
  }

  await prisma.authSession.update({
    where: { id: session.id },
    data: { lastSeenAt: new Date() },
  });

  return session;
}

export async function getSessionFromRequest(request: FastifyRequest) {
  return getSessionByToken(readSessionTokenFromRequest(request));
}

export async function requireRole(request: FastifyRequest, role: SessionRole) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    throw new AuthError(401, "Authentication required.");
  }

  if (session.account.role !== role) {
    throw new AuthError(403, "Forbidden.");
  }

  return session;
}

export function serializeSession(
  session: NonNullable<Awaited<ReturnType<typeof getSessionByToken>>>,
) {
  return {
    account: {
      email: session.account.email,
      id: session.account.id,
      name: session.account.name,
      role: session.account.role,
    },
    client: session.account.client
      ? {
          accessEndsAt: session.account.client.accessEndsAt?.toISOString() ?? null,
          devices: session.account.client.devices,
          email: session.account.client.email,
          id: session.account.client.id,
          name: session.account.client.name,
          plan: session.account.client.plan,
          region: session.account.client.region,
          status: session.account.client.status,
        }
      : null,
    createdAt: session.createdAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    role: session.account.role,
  };
}
