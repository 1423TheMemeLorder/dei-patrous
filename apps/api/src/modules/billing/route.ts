import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import { prisma } from "../../lib/prisma.js";
import { logActivityEvent } from "../activity/log-event.js";
import { type AuthError, requireRole } from "../auth/session.js";
import {
  expireInvoice,
  invalidateInvoice,
  provisionClientAccessFromInvoice,
  reconcileExpiredClientAccess,
  serializeInvoice,
} from "./lifecycle.js";

const invoiceParamsSchema = z.object({
  invoiceId: z.string().min(1),
});

const invoiceActionSchema = z.object({
  action: z.enum(["settle", "expire", "invalidate"]),
  confirmations: z.coerce.number().int().nonnegative().optional(),
});

const btcpayWebhookSchema = z
  .object({
    btcpayId: z.string().optional(),
    confirmations: z.coerce.number().int().nonnegative().optional(),
    id: z.string().optional(),
    invoiceId: z.string().optional(),
    status: z.string().optional(),
    type: z.string().optional(),
  })
  .passthrough();

export const registerBillingRoutes: FastifyPluginAsync = async (app) => {
  app.get("/invoices", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    await reconcileExpiredClientAccess(prisma);

    const invoices = await prisma.invoice.findMany({
      orderBy: { createdAt: "desc" },
    });
    return {
      invoices: invoices.map(serializeInvoice),
    };
  });

  app.get("/providers", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    return {
      providers: [
        {
          name: "BTCPay Server",
          enabled: false,
          purpose: "Self-hosted Bitcoin invoice creation and webhook settlement",
        },
      ],
    };
  });

  app.get("/invoices/:invoiceId", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const { invoiceId } = invoiceParamsSchema.parse(request.params);
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });

    if (!invoice) {
      reply.code(404);
      return { error: "Invoice not found." };
    }

    const client = await prisma.client.findFirst({
      where: { email: invoice.clientEmail },
      select: { id: true, name: true, email: true, plan: true },
    });

    return {
      invoice: serializeInvoice(invoice),
      client: client ?? null,
    };
  });

  app.post("/invoices/:invoiceId/actions", async (request, reply) => {
    try {
      await requireRole(request, "admin");
    } catch (error) {
      const authError = error as AuthError;
      reply.code(authError.statusCode);
      return { error: authError.message };
    }

    const { invoiceId } = invoiceParamsSchema.parse(request.params);
    const payload = invoiceActionSchema.parse(request.body);
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });

    if (!invoice) {
      reply.code(404);
      return { error: "Invoice not found." };
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (payload.action === "settle") {
        return provisionClientAccessFromInvoice(
          tx,
          invoice,
          payload.confirmations === undefined
            ? undefined
            : { confirmations: payload.confirmations },
        );
      }

      if (payload.action === "expire") {
        return expireInvoice(tx, invoice);
      }

      return invalidateInvoice(tx, invoice);
    });

    return { invoice: serializeInvoice(updated) };
  });

  app.post("/webhooks/btcpay", async (request, reply) => {
    const payload = btcpayWebhookSchema.parse(request.body);
    const lookupId = payload.btcpayId ?? payload.invoiceId ?? payload.id;

    if (!lookupId) {
      reply.code(400);
      return { error: "Missing BTCPay invoice identifier." };
    }

    const invoice = await prisma.invoice.findFirst({
      where: {
        OR: [{ btcpayId: lookupId }, { id: lookupId }],
      },
    });

    if (!invoice) {
      reply.code(404);
      return { error: "Invoice not found." };
    }

    const status = (payload.status ?? payload.type ?? "").toLowerCase();
    let updated = invoice;

    if (["settled", "complete", "confirmed", "paid"].some((value) => status.includes(value))) {
      updated = await prisma.$transaction((tx) =>
        provisionClientAccessFromInvoice(
          tx,
          invoice,
          payload.confirmations === undefined
            ? undefined
            : { confirmations: payload.confirmations },
        ),
      );
    } else if (status.includes("expire")) {
      updated = await prisma.$transaction((tx) => expireInvoice(tx, invoice));
    } else if (status.includes("invalid")) {
      updated = await prisma.$transaction((tx) => invalidateInvoice(tx, invoice));
    } else {
      await logActivityEvent(prisma, {
        clientEmail: invoice.clientEmail,
        message: `BTCPay webhook received for ${invoice.btcpayId} with unsupported status ${status || "unknown"}`,
        severity: "warn",
        type: "admin",
      });
    }

    return {
      accepted: true,
      invoice: serializeInvoice(updated),
    };
  });
};
