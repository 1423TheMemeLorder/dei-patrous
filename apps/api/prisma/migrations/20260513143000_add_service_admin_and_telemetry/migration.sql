ALTER TABLE "VpnNode"
  ADD COLUMN "adminState" TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN "cpuLoadPct" DOUBLE PRECISION,
  ADD COLUMN "memoryUsedPct" DOUBLE PRECISION,
  ADD COLUMN "rxMbps" DOUBLE PRECISION,
  ADD COLUMN "txMbps" DOUBLE PRECISION,
  ADD COLUMN "latencyMs" INTEGER,
  ADD COLUMN "packetLossPct" DOUBLE PRECISION,
  ADD COLUMN "handshakeAgeSeconds" INTEGER;

ALTER TABLE "Client"
  ADD COLUMN "accessEndsAt" TIMESTAMP(3),
  ADD COLUMN "lastPaidAt" TIMESTAMP(3),
  ADD COLUMN "lastInvoiceBtcpayId" TEXT;

ALTER TABLE "Invoice"
  ADD COLUMN "provisionedAt" TIMESTAMP(3);

CREATE INDEX "VpnNode_adminState_idx" ON "VpnNode"("adminState");
CREATE INDEX "Client_accessEndsAt_idx" ON "Client"("accessEndsAt");