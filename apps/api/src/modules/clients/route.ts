import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { env } from "../../lib/env.js";
import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { createOpaqueToken, hashOpaqueToken, hashPassword } from "../auth/security.js";
import { AuthError, requireRole } from "../auth/session.js";
import {
  nextGraceAccessDate,
  reconcileExpiredClientAccess,
  serializeInvoice,
} from "../billing/lifecycle.js";
import { readPlatformSettings } from "../settings/platform-settings.js";
import {
  getPlanDeviceLimit,
  issueClientDevice,
  listClientDevices,
  revokeClientDevice,
  syncClientDeviceEntitlements,
} from "./device-service.js";

const clientParamsSchema = z.object({
  clientId: z.string().min(1),
});

const manualClientCreateSchema = z.object({
  accessEndsAt: z.string().datetime({ offset: true }).nullable().optional(),
  createAccount: z.boolean().default(true),
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(120),
  plan: z.enum(["free", "pro", "enterprise"]).default("pro"),
  region: z.string().trim().min(2).max(80).default("Unassigned"),
  status: z.enum(["active", "pending", "suspended"]).default("active"),
});

const clientActionSchema = z.object({
  action: z.enum(["send-reset-email", "suspend", "reactivate", "set-plan"]),
  plan: z.enum(["free", "pro", "enterprise"]).optional(),
  reactivationPeriodDays: z.number().int().positive().max(3650).nullable().optional(),
  reactivationEndsAt: z.string().datetime({ offset: true }).optional(),
});

const clientProfileUpdateSchema = z
  .object({
    email: z.string().trim().email().optional(),
    name: z.string().trim().min(2).max(120).optional(),
    region: z.string().trim().min(2).max(80).optional(),
  })
  .refine(
    (value) => value.email !== undefined || value.name !== undefined || value.region !== undefined,
    {
      message: "Provide at least one field to update.",
    },
  );

const issueDeviceSchema = z.object({
  name: z.string().min(2).max(80),
  platform: z.enum(["android", "ios", "linux", "macos", "router", "windows"]),
});

const meDeviceParamsSchema = z.object({
  deviceId: z.string().min(1),
});

const meDeviceActionSchema = z.object({
  action: z.enum(["revoke"]),
});

function serializeActivityEvent(event: {
  clientEmail: string | null;
  createdAt: Date;
  id: string;
  message: string;
  nodeLabel: string | null;
  severity: string;
  sourceIp: string | null;
  type: string;
}) {
  return {
    clientEmail: event.clientEmail,
    createdAt: event.createdAt.toISOString(),
    id: event.id,
    message: event.message,
    nodeLabel: event.nodeLabel,
    severity: event.severity,
    sourceIp: event.sourceIp,
    type: event.type,
  };
}

function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * 3_600_000);
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 86_400_000);
}

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

function serializeClient(client: {
  accessEndsAt: Date | null;
  devices: number;
  email: string;
  id: string;
  joinedAt: Date;
  lastInvoiceBtcpayId: string | null;
  lastPaidAt: Date | null;
  name: string;
  plan: string;
  region: string;
  status: string;
}) {
  return {
    accessEndsAt: client.accessEndsAt?.toISOString() ?? null,
    devices: client.devices,
    email: client.email,
    id: client.id,
    joinedAt: client.joinedAt.toISOString(),
    lastInvoiceBtcpayId: client.lastInvoiceBtcpayId,
    lastPaidAt: client.lastPaidAt?.toISOString() ?? null,
    name: client.name,
    plan: client.plan,
    region: client.region,
    status: client.status,
  };
}

function resolveReactivationAccessEndDate(
  plan: string,
  current: Date | null,
  reactivationPeriodDays: number | null | undefined,
  reactivationEndsAt: string | undefined,
) {
  if (plan === "free" || reactivationPeriodDays === null) {
    return null;
  }

  if (reactivationEndsAt) {
    return new Date(reactivationEndsAt);
  }

  const now = new Date();
  const accessBase = current && current > now ? current : now;
  return addDays(accessBase, reactivationPeriodDays ?? 30);
}

function describeReactivationWindow(days: number | null | undefined, endsAt: string | undefined) {
  if (days === null) {
    return "with no expiry";
  }

  if (endsAt) {
    return `until ${new Date(endsAt).toISOString().slice(0, 10)}`;
  }

  const value = days ?? 30;
  return `for ${value} day${value === 1 ? "" : "s"}`;
}

function describeClientProfileChanges(changes: Array<{ field: string; from: string; to: string }>) {
  return changes
    .map((change) => `${change.field} from "${change.from}" to "${change.to}"`)
    .join("; ");
}

export const registerClientRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    await reconcileExpiredClientAccess(prisma);

    const clients = await prisma.client.findMany({
      orderBy: { joinedAt: "desc" },
    });
    return { clients };
  });

  app.post("/", async (request, reply) => {
    try {
      const session = await requireRole(request, "admin");
      const payload = manualClientCreateSchema.parse(request.body);

      const duplicateClient = await prisma.client.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
      if (duplicateClient) {
        reply.code(409);
        return { error: "A client with that email already exists." };
      }

      const duplicateAccount = await prisma.account.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
      if (duplicateAccount && payload.createAccount) {
        reply.code(409);
        return { error: "An account with that email already exists." };
      }

      const now = new Date();
      const accessEndsAt =
        payload.plan === "free"
          ? null
          : payload.accessEndsAt
            ? new Date(payload.accessEndsAt)
            : payload.status === "active"
              ? addDays(now, 30)
              : null;

      if (accessEndsAt && accessEndsAt <= now) {
        reply.code(400);
        return { error: "Access end date must be in the future." };
      }

      const client = await prisma.$transaction(async (tx) => {
        const created = await tx.client.create({
          data: {
            accessEndsAt,
            email: payload.email,
            name: payload.name,
            plan: payload.plan,
            region: payload.region,
            status: payload.status,
          },
        });

        if (payload.createAccount) {
          await tx.account.create({
            data: {
              clientId: created.id,
              email: created.email,
              name: created.name,
              passwordHash: hashPassword(createOpaqueToken(18)),
              role: "customer",
            },
          });
        }

        await logActivityEvent(tx, {
          clientEmail: created.email,
          message: `${session.account.email} manually added client ${created.email}`,
          severity: "info",
          sourceIp: request.ip,
          type: "admin",
        });

        return created;
      });

      reply.code(201);
      return {
        client: serializeClient(client),
        message: "Client added.",
      };
    } catch (error) {
      const authError = error as AuthError;
      if (authError?.statusCode) {
        reply.code(authError.statusCode);
        return { error: authError.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Client creation failed." };
    }
  });

  app.get("/:clientId/overview", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    await reconcileExpiredClientAccess(prisma);

    const { clientId } = clientParamsSchema.parse(request.params);
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: {
        account: {
          select: {
            email: true,
            lastSignedInAt: true,
          },
        },
      },
    });

    if (!client) {
      reply.code(404);
      return { error: "Client not found." };
    }

    const [transactions, recentEvents, devices, latestReset] = await Promise.all([
      prisma.invoice.findMany({
        where: { clientEmail: client.email },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
      prisma.activityEvent.findMany({
        where: { clientEmail: client.email },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      listClientDevices(prisma, client.id),
      prisma.passwordResetRequest.findFirst({
        where: {
          account: {
            clientId: client.id,
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000);
    const lastThirtyDays = recentEvents.filter((event) => event.createdAt >= thirtyDaysAgo);
    const settledRevenue = transactions
      .filter((invoice) => invoice.status === "settled")
      .reduce((total, invoice) => total + invoice.amountUsd, 0);
    const pendingRevenue = transactions
      .filter((invoice) => invoice.status === "pending")
      .reduce((total, invoice) => total + invoice.amountUsd, 0);
    const activeDevices = devices.filter((device) => device.status === "active").length;
    const connectionEvents = lastThirtyDays.filter((event) => event.type === "connection").length;
    const disconnectEvents = lastThirtyDays.filter((event) => event.type === "disconnect").length;
    const adminEvents = lastThirtyDays.filter((event) => event.type === "admin").length;
    const exitRegions = Array.from(
      new Set(
        devices
          .map((device) => (device.node ? `${device.node.countryCode}-${device.node.city}` : null))
          .filter((value): value is string => Boolean(value)),
      ),
    );

    return {
      client: {
        accessEndsAt: client.accessEndsAt?.toISOString() ?? null,
        devices: client.devices,
        email: client.email,
        id: client.id,
        joinedAt: client.joinedAt.toISOString(),
        lastInvoiceBtcpayId: client.lastInvoiceBtcpayId,
        lastPaidAt: client.lastPaidAt?.toISOString() ?? null,
        name: client.name,
        plan: client.plan,
        region: client.region,
        status: client.status,
      },
      devices,
      events: recentEvents.map(serializeActivityEvent),
      passwordReset: latestReset
        ? {
            consumedAt: latestReset.consumedAt?.toISOString() ?? null,
            createdAt: latestReset.createdAt.toISOString(),
            expiresAt: latestReset.expiresAt.toISOString(),
            requestedByEmail: latestReset.requestedByEmail,
          }
        : null,
      session: {
        adminEvents30d: adminEvents,
        connectionEvents30d: connectionEvents,
        disconnectEvents30d: disconnectEvents,
        exitRegions,
        lastActivityAt: recentEvents[0]?.createdAt.toISOString() ?? null,
        lastSignedInAt: client.account?.lastSignedInAt?.toISOString() ?? null,
        registeredAccountEmail: client.account?.email ?? null,
      },
      transactions: transactions.map(serializeInvoice),
      commercial: {
        pendingRevenueUsd: Number(pendingRevenue.toFixed(2)),
        settledRevenueUsd: Number(settledRevenue.toFixed(2)),
        totalTransactions: transactions.length,
      },
      traffic: {
        activeDevices,
        provisionedDevices: devices.length,
        suspendedDevices: devices.filter((device) => device.status === "disabled").length,
      },
    };
  });

  app.get("/:clientId/activity", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const { clientId } = clientParamsSchema.parse(request.params);
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: {
        email: true,
        id: true,
        name: true,
      },
    });

    if (!client) {
      reply.code(404);
      return { error: "Client not found." };
    }

    const events = await prisma.activityEvent.findMany({
      where: { clientEmail: client.email },
      orderBy: { createdAt: "desc" },
    });

    return {
      client,
      events: events.map(serializeActivityEvent),
    };
  });

  app.get("/:clientId/transactions", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const { clientId } = clientParamsSchema.parse(request.params);
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: {
        email: true,
        id: true,
        name: true,
      },
    });

    if (!client) {
      reply.code(404);
      return { error: "Client not found." };
    }

    const transactions = await prisma.invoice.findMany({
      where: { clientEmail: client.email },
      orderBy: { createdAt: "desc" },
    });
    const settledRevenueUsd = transactions
      .filter((invoice) => invoice.status === "settled")
      .reduce((total, invoice) => total + invoice.amountUsd, 0);

    return {
      client,
      commercial: {
        settledRevenueUsd: Number(settledRevenueUsd.toFixed(2)),
        totalTransactions: transactions.length,
      },
      transactions: transactions.map(serializeInvoice),
    };
  });

  app.patch("/:clientId", async (request, reply) => {
    try {
      const session = await requireRole(request, "admin");
      const { clientId } = clientParamsSchema.parse(request.params);
      const payload = clientProfileUpdateSchema.parse(request.body);

      const client = await prisma.client.findUnique({
        where: { id: clientId },
        include: {
          account: {
            select: {
              email: true,
              id: true,
            },
          },
        },
      });

      if (!client) {
        reply.code(404);
        return { error: "Client not found." };
      }

      const nextName = payload.name ?? client.name;
      const nextEmail = payload.email ?? client.email;
      const nextRegion = payload.region ?? client.region;

      const changes = [
        nextName !== client.name ? { field: "name", from: client.name, to: nextName } : null,
        nextEmail !== client.email ? { field: "email", from: client.email, to: nextEmail } : null,
        nextRegion !== client.region
          ? { field: "region", from: client.region, to: nextRegion }
          : null,
      ].filter((value): value is { field: string; from: string; to: string } => value !== null);

      if (changes.length === 0) {
        return {
          client: {
            accessEndsAt: client.accessEndsAt?.toISOString() ?? null,
            devices: client.devices,
            email: client.email,
            id: client.id,
            joinedAt: client.joinedAt.toISOString(),
            lastInvoiceBtcpayId: client.lastInvoiceBtcpayId,
            lastPaidAt: client.lastPaidAt?.toISOString() ?? null,
            name: client.name,
            plan: client.plan,
            region: client.region,
            status: client.status,
          },
          message: "No changes detected.",
        };
      }

      if (nextEmail !== client.email) {
        const duplicateClient = await prisma.client.findFirst({
          where: {
            email: nextEmail,
            id: { not: client.id },
          },
          select: { id: true },
        });
        if (duplicateClient) {
          reply.code(409);
          return { error: "Another client already uses that email address." };
        }

        const duplicateAccount = await prisma.account.findFirst({
          where: {
            email: nextEmail,
            ...(client.account?.id ? { id: { not: client.account.id } } : {}),
          },
          select: { id: true },
        });
        if (duplicateAccount) {
          reply.code(409);
          return { error: "Another account already uses that email address." };
        }
      }

      const updatedClient = await prisma.$transaction(async (tx) => {
        const accountByCurrentEmail = client.account
          ? client.account
          : await tx.account.findUnique({
              where: { email: client.email },
              select: { email: true, id: true },
            });

        if (nextEmail !== client.email) {
          await tx.invoice.updateMany({
            where: { clientEmail: client.email },
            data: { clientEmail: nextEmail },
          });
          await tx.activityEvent.updateMany({
            where: { clientEmail: client.email },
            data: { clientEmail: nextEmail },
          });

          if (accountByCurrentEmail) {
            await tx.account.update({
              where: { id: accountByCurrentEmail.id },
              data: {
                email: nextEmail,
                name: nextName,
              },
            });
          }
        } else if (nextName !== client.name && accountByCurrentEmail) {
          await tx.account.update({
            where: { id: accountByCurrentEmail.id },
            data: { name: nextName },
          });
        }

        const updated = await tx.client.update({
          where: { id: client.id },
          data: {
            email: nextEmail,
            name: nextName,
            region: nextRegion,
          },
        });

        await logActivityEvent(tx, {
          clientEmail: nextEmail,
          message: `${session.account.email} updated client ${nextEmail}: ${describeClientProfileChanges(changes)}`,
          severity: "info",
          sourceIp: request.ip,
          type: "admin",
        });

        return updated;
      });

      return {
        client: {
          accessEndsAt: updatedClient.accessEndsAt?.toISOString() ?? null,
          devices: updatedClient.devices,
          email: updatedClient.email,
          id: updatedClient.id,
          joinedAt: updatedClient.joinedAt.toISOString(),
          lastInvoiceBtcpayId: updatedClient.lastInvoiceBtcpayId,
          lastPaidAt: updatedClient.lastPaidAt?.toISOString() ?? null,
          name: updatedClient.name,
          plan: updatedClient.plan,
          region: updatedClient.region,
          status: updatedClient.status,
        },
        message: "Client profile updated.",
      };
    } catch (error) {
      const authError = error as AuthError;
      if (authError?.statusCode) {
        reply.code(authError.statusCode);
        return { error: authError.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Client update failed." };
    }
  });

  app.post("/:clientId/actions", async (request, reply) => {
    try {
      const session = await requireRole(request, "admin");

      await reconcileExpiredClientAccess(prisma);

      const { clientId } = clientParamsSchema.parse(request.params);
      const payload = clientActionSchema.parse(request.body);

      const client = await prisma.client.findUnique({ where: { id: clientId } });

      if (!client) {
        reply.code(404);
        return { error: "Client not found." };
      }

      if (payload.action === "send-reset-email") {
        const cooldownUntil = addMinutes(new Date(), -1);
        const accountForCooldown = await prisma.account.findUnique({
          where: { email: client.email },
          select: { id: true },
        });
        if (accountForCooldown) {
          const recentReset = await prisma.passwordResetRequest.findFirst({
            where: {
              accountId: accountForCooldown.id,
              createdAt: { gt: cooldownUntil },
            },
            orderBy: { createdAt: "desc" },
          });

          if (recentReset) {
            const resetAvailableAt = addMinutes(recentReset.createdAt, 1);
            reply.code(429);
            return {
              error: "Wait before sending another password reset email.",
              resetAvailableAt: resetAvailableAt.toISOString(),
            };
          }
        }

        const previewToken = createOpaqueToken(32);
        const expiresAt = addHours(new Date(), 24);

        await prisma.$transaction(async (tx) => {
          let account = await tx.account.findUnique({ where: { email: client.email } });

          if (!account) {
            account = await tx.account.create({
              data: {
                clientId: client.id,
                email: client.email,
                name: client.name,
                passwordHash: hashPassword(createOpaqueToken(18)),
                role: "customer",
              },
            });
          } else if (!account.clientId) {
            account = await tx.account.update({
              where: { id: account.id },
              data: {
                clientId: client.id,
                role: "customer",
              },
            });
          }

          await tx.passwordResetRequest.deleteMany({
            where: {
              accountId: account.id,
              consumedAt: null,
            },
          });

          await tx.passwordResetRequest.create({
            data: {
              accountId: account.id,
              expiresAt,
              requestedByEmail: session.account.email,
              tokenHash: hashOpaqueToken(previewToken),
            },
          });

          await logActivityEvent(tx, {
            clientEmail: client.email,
            message: `Password reset email queued for ${client.email}`,
            severity: "info",
            sourceIp: request.ip,
            type: "admin",
          });
        });

        return {
          message: `Password reset email queued for ${client.email}.`,
          previewUrl: `${env.APP_ORIGIN}/sign-in?reset=${previewToken}`,
          resetAvailableAt: addMinutes(new Date(), 1).toISOString(),
        };
      }

      const updated = await prisma.$transaction(async (tx) => {
        if (payload.action === "suspend") {
          const suspended = await tx.client.update({
            where: { id: client.id },
            data: { status: "suspended" },
          });
          await syncClientDeviceEntitlements(tx, client.id, false);

          await logActivityEvent(tx, {
            clientEmail: suspended.email,
            message: `Client ${suspended.email} was suspended by an operator`,
            severity: "warn",
            type: "admin",
          });

          return suspended;
        }

        if (payload.action === "reactivate") {
          if (payload.reactivationEndsAt) {
            const explicitEndDate = new Date(payload.reactivationEndsAt);
            if (Number.isNaN(explicitEndDate.getTime()) || explicitEndDate <= new Date()) {
              reply.code(400);
              return { error: "Choose a reactivation date in the future." };
            }
          }

          const accessEndsAt = resolveReactivationAccessEndDate(
            client.plan,
            client.accessEndsAt,
            payload.reactivationPeriodDays,
            payload.reactivationEndsAt,
          );
          const reactivated = await tx.client.update({
            where: { id: client.id },
            data: {
              accessEndsAt,
              status: "active",
            },
          });
          await syncClientDeviceEntitlements(tx, client.id, true);

          await logActivityEvent(tx, {
            clientEmail: reactivated.email,
            message: `Client ${reactivated.email} was reactivated by an operator ${describeReactivationWindow(payload.reactivationPeriodDays, payload.reactivationEndsAt)}`,
            severity: "info",
            type: "admin",
          });

          return reactivated;
        }

        if (!payload.plan) {
          throw new Error("Plan is required for set-plan actions.");
        }

        const updatedClient = await tx.client.update({
          where: { id: client.id },
          data: {
            accessEndsAt:
              payload.plan === "free"
                ? null
                : nextGraceAccessDate(payload.plan, client.accessEndsAt),
            plan: payload.plan,
            status: payload.plan === "free" ? "active" : client.status,
          },
        });
        await syncClientDeviceEntitlements(
          tx,
          client.id,
          payload.plan !== "free" ? client.status === "active" : true,
        );

        await logActivityEvent(tx, {
          clientEmail: updatedClient.email,
          message: `Client ${updatedClient.email} moved to the ${payload.plan} plan`,
          severity: "info",
          type: "admin",
        });

        return updatedClient;
      });

      return { client: updated };
    } catch (error) {
      const authError = error as AuthError;
      if (authError?.statusCode) {
        reply.code(authError.statusCode);
        return { error: authError.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Client action failed." };
    }
  });

  app.get("/me", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      if (!(await readPlatformSettings()).customerPortalEnabled) {
        reply.code(403);
        return { error: "Customer portal is currently disabled." };
      }
      await reconcileExpiredClientAccess(prisma);

      const clientId = session.account.clientId;
      if (!clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      const client = await prisma.client.findUnique({ where: { id: clientId } });
      if (!client) {
        reply.code(404);
        return { error: "Client not found." };
      }

      return {
        client: {
          accessEndsAt: client.accessEndsAt?.toISOString() ?? null,
          devices: client.devices,
          email: client.email,
          id: client.id,
          name: client.name,
          plan: client.plan,
          region: client.region,
          status: client.status,
        },
        deviceLimit: await getPlanDeviceLimit(client.plan),
      };
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }
  });

  app.get("/me/devices", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      if (!(await readPlatformSettings()).customerPortalEnabled) {
        reply.code(403);
        return { error: "Customer portal is currently disabled." };
      }
      const clientId = session.account.clientId;
      if (!clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      return {
        devices: await listClientDevices(prisma, clientId),
      };
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }
  });

  app.post("/me/devices/issue", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      if (!(await readPlatformSettings()).customerPortalEnabled) {
        reply.code(403);
        return { error: "Customer portal is currently disabled." };
      }
      const payload = issueDeviceSchema.parse(request.body);
      const clientId = session.account.clientId;

      if (!clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      await reconcileExpiredClientAccess(prisma);

      const client = await prisma.client.findUnique({
        where: { id: clientId },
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
      });

      if (!client) {
        reply.code(404);
        return { error: "Client not found." };
      }

      const issued = await prisma.$transaction((tx) =>
        issueClientDevice(tx, {
          accountId: session.account.id,
          client,
          deviceName: payload.name,
          platform: payload.platform,
        }),
      );

      await logActivityEvent(prisma, {
        clientEmail: client.email,
        message: `New VPN device ${payload.name} was issued for ${client.email}`,
        severity: "info",
        sourceIp: request.ip,
        type: "admin",
      });

      reply.header("content-disposition", `attachment; filename=\"${issued.fileName}\"`);
      reply.header("content-type", "text/plain; charset=utf-8");
      reply.header("x-device-id", issued.device.id);

      return issued.config;
    } catch (error) {
      if (error instanceof AuthError) {
        reply.code(error.statusCode);
        return { error: error.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Device issuance failed." };
    }
  });

  app.post("/me/devices/:deviceId/actions", async (request, reply) => {
    try {
      const session = await requireRole(request, "customer");
      if (!(await readPlatformSettings()).customerPortalEnabled) {
        reply.code(403);
        return { error: "Customer portal is currently disabled." };
      }
      const { deviceId } = meDeviceParamsSchema.parse(request.params);
      const payload = meDeviceActionSchema.parse(request.body);

      const clientId = session.account.clientId;
      if (!clientId) {
        reply.code(404);
        return { error: "Customer account is not linked to a client record." };
      }

      if (payload.action !== "revoke") {
        reply.code(400);
        return { error: "Unsupported device action." };
      }

      const revoked = await prisma.$transaction((tx) =>
        revokeClientDevice(tx, {
          clientId,
          deviceId,
        }),
      );

      await logActivityEvent(prisma, {
        clientEmail: session.account.client?.email ?? null,
        message: `VPN device ${revoked.name} was revoked by ${session.account.email}`,
        severity: "warn",
        sourceIp: request.ip,
        type: "admin",
      });

      return { ok: true };
    } catch (error) {
      if (error instanceof AuthError) {
        reply.code(error.statusCode);
        return { error: error.message };
      }

      reply.code(400);
      return { error: error instanceof Error ? error.message : "Device action failed." };
    }
  });
};
