CREATE TABLE "Invoice" (
  "id" TEXT NOT NULL,
  "btcpayId" TEXT NOT NULL,
  "clientEmail" TEXT NOT NULL,
  "amountSats" BIGINT NOT NULL,
  "amountUsd" DOUBLE PRECISION NOT NULL,
  "currency" TEXT NOT NULL,
  "plan" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "confirmations" INTEGER NOT NULL DEFAULT 0,
  "settledAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Invoice_btcpayId_key" ON "Invoice"("btcpayId");
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");
CREATE INDEX "Invoice_clientEmail_idx" ON "Invoice"("clientEmail");
CREATE INDEX "Invoice_createdAt_idx" ON "Invoice"("createdAt");
