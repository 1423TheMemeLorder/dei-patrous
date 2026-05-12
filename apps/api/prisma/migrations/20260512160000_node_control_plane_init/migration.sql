CREATE TABLE "NodeEnrollmentToken" (
  "id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "countryCode" VARCHAR(2) NOT NULL,
  "countryName" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "tokenPreview" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "redeemedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "NodeEnrollmentToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VpnNode" (
  "id" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "countryCode" VARCHAR(2) NOT NULL,
  "countryName" TEXT NOT NULL,
  "hostname" TEXT NOT NULL,
  "publicIp" TEXT NOT NULL,
  "engine" TEXT NOT NULL,
  "agentVersion" TEXT NOT NULL,
  "availableSlots" INTEGER NOT NULL DEFAULT 0,
  "connectedClients" INTEGER NOT NULL DEFAULT 0,
  "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "nodeTokenHash" TEXT NOT NULL,
  "machineFingerprint" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "VpnNode_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "NodeEnrollmentToken_tokenHash_key" ON "NodeEnrollmentToken"("tokenHash");
CREATE INDEX "NodeEnrollmentToken_countryCode_city_idx" ON "NodeEnrollmentToken"("countryCode", "city");
CREATE INDEX "NodeEnrollmentToken_expiresAt_idx" ON "NodeEnrollmentToken"("expiresAt");

CREATE INDEX "VpnNode_countryCode_city_idx" ON "VpnNode"("countryCode", "city");
CREATE INDEX "VpnNode_lastSeenAt_idx" ON "VpnNode"("lastSeenAt");
CREATE INDEX "VpnNode_machineFingerprint_idx" ON "VpnNode"("machineFingerprint");
