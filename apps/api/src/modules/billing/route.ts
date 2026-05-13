import type { FastifyPluginAsync } from "fastify";

import { prisma } from "../../lib/prisma.js";

export const registerBillingRoutes: FastifyPluginAsync = async (app) => {
  app.get("/invoices", async () => {
    const invoices = await prisma.invoice.findMany({
      orderBy: { createdAt: "desc" },
    });
    // BigInt is not JSON-serialisable — convert amountSats to a regular number
    return {
      invoices: invoices.map((inv) => ({
        ...inv,
        amountSats: Number(inv.amountSats),
      })),
    };
  });

  app.get("/providers", async () => ({
    providers: [
      {
        name: "BTCPay Server",
        enabled: false,
        purpose: "Self-hosted Bitcoin invoice creation and webhook settlement",
      },
    ],
  }));

  app.post("/webhooks/btcpay", async () => ({
    accepted: true,
    nextStep: "Verify the signature, settle the invoice, then enable service access.",
  }));
};
