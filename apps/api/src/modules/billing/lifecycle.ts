import type { Invoice, Prisma, PrismaClient } from "@prisma/client";

import { logActivityEvent } from "../activity/log-event.js";
import { syncClientDeviceEntitlements } from "../clients/device-service.js";

type DbClient = Prisma.TransactionClient | PrismaClient;

const BILLING_WINDOW_DAYS = 30;
const MANUAL_GRACE_DAYS = 7;

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 86_400_000);
}

function displayNameFromEmail(email: string) {
  const base = email.split("@")[0] ?? email;
  return base
    .split(/[._-]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export function serializeInvoice(invoice: Invoice) {
  return {
    ...invoice,
    amountSats: Number(invoice.amountSats),
  };
}

export async function reconcileExpiredClientAccess(db: DbClient) {
  const now = new Date();
  const expiredClients = await db.client.findMany({
    where: {
      accessEndsAt: { lt: now },
      plan: { not: "free" },
      status: "active",
    },
    select: {
      email: true,
      id: true,
      name: true,
    },
  });

  if (expiredClients.length === 0) {
    return 0;
  }

  for (const client of expiredClients) {
    await db.client.update({
      where: { id: client.id },
      data: { status: "suspended" },
    });
    await syncClientDeviceEntitlements(db, client.id, false);

    await logActivityEvent(db, {
      clientEmail: client.email,
      message: `Client access expired and was auto-suspended for ${client.name}`,
      severity: "warn",
      type: "admin",
    });
  }

  return expiredClients.length;
}

export async function provisionClientAccessFromInvoice(
  db: DbClient,
  invoice: Invoice,
  options?: {
    confirmations?: number;
    settledAt?: Date;
  },
) {
  const settledAt = options?.settledAt ?? new Date();
  const existingClient = await db.client.findUnique({
    where: { email: invoice.clientEmail },
  });

  const accessBase =
    existingClient?.accessEndsAt && existingClient.accessEndsAt > settledAt
      ? existingClient.accessEndsAt
      : settledAt;
  const accessEndsAt = invoice.plan === "free" ? null : addDays(accessBase, BILLING_WINDOW_DAYS);

  const client = await db.client.upsert({
    where: { email: invoice.clientEmail },
    update: {
      accessEndsAt,
      lastInvoiceBtcpayId: invoice.btcpayId,
      lastPaidAt: settledAt,
      plan: invoice.plan,
      status: "active",
    },
    create: {
      accessEndsAt,
      email: invoice.clientEmail,
      joinedAt: settledAt,
      lastInvoiceBtcpayId: invoice.btcpayId,
      lastPaidAt: settledAt,
      name: displayNameFromEmail(invoice.clientEmail),
      plan: invoice.plan,
      region: "Unassigned",
      status: "active",
    },
  });

  const updatedInvoice = await db.invoice.update({
    where: { id: invoice.id },
    data: {
      confirmations: Math.max(options?.confirmations ?? invoice.confirmations, 6),
      provisionedAt: new Date(),
      settledAt,
      status: "settled",
    },
  });

  await logActivityEvent(db, {
    clientEmail: client.email,
    message: `Service activated for ${client.email} on the ${invoice.plan} plan`,
    severity: "info",
    type: "admin",
  });

  await syncClientDeviceEntitlements(db, client.id, true);

  return updatedInvoice;
}

export async function expireInvoice(db: DbClient, invoice: Invoice) {
  const updatedInvoice = await db.invoice.update({
    where: { id: invoice.id },
    data: {
      status: "expired",
    },
  });

  await logActivityEvent(db, {
    clientEmail: invoice.clientEmail,
    message: `Invoice ${invoice.btcpayId} expired before settlement`,
    severity: "warn",
    type: "admin",
  });

  return updatedInvoice;
}

export async function invalidateInvoice(db: DbClient, invoice: Invoice) {
  const updatedInvoice = await db.invoice.update({
    where: { id: invoice.id },
    data: {
      status: "invalid",
    },
  });

  await logActivityEvent(db, {
    clientEmail: invoice.clientEmail,
    message: `Invoice ${invoice.btcpayId} was marked invalid`,
    severity: "error",
    type: "admin",
  });

  return updatedInvoice;
}

export function nextGraceAccessDate(plan: string, current: Date | null) {
  if (plan === "free") return null;

  const now = new Date();
  if (current && current > now) return current;
  return addDays(now, MANUAL_GRACE_DAYS);
}
