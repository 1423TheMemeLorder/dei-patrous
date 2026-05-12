import type { FastifyPluginAsync } from "fastify";

export const registerBillingRoutes: FastifyPluginAsync = async (app) => {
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
