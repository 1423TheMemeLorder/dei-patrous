ALTER TABLE "VpnNode"
  ADD COLUMN "listenPort" INTEGER NOT NULL DEFAULT 51820,
  ADD COLUMN "wireguardPublicKey" TEXT;

CREATE TABLE "Account" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "clientId" TEXT,
  "lastSignedInAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuthSession" (
  "id" TEXT NOT NULL,
  "accountId" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClientDevice" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "accountId" TEXT,
  "nodeId" TEXT,
  "poolId" TEXT,
  "name" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "publicKey" TEXT NOT NULL,
  "ipv4Address" TEXT NOT NULL,
  "dnsServer" TEXT NOT NULL DEFAULT '1.1.1.1',
  "status" TEXT NOT NULL DEFAULT 'active',
  "lastConfigIssuedAt" TIMESTAMP(3),
  "lastSeenAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ClientDevice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Account_email_key" ON "Account"("email");
CREATE UNIQUE INDEX "Account_clientId_key" ON "Account"("clientId");
CREATE INDEX "Account_role_idx" ON "Account"("role");

CREATE UNIQUE INDEX "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");
CREATE INDEX "AuthSession_accountId_idx" ON "AuthSession"("accountId");
CREATE INDEX "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");
CREATE INDEX "AuthSession_role_idx" ON "AuthSession"("role");

CREATE UNIQUE INDEX "ClientDevice_ipv4Address_key" ON "ClientDevice"("ipv4Address");
CREATE UNIQUE INDEX "ClientDevice_clientId_publicKey_key" ON "ClientDevice"("clientId", "publicKey");
CREATE INDEX "ClientDevice_accountId_idx" ON "ClientDevice"("accountId");
CREATE INDEX "ClientDevice_clientId_status_idx" ON "ClientDevice"("clientId", "status");
CREATE INDEX "ClientDevice_nodeId_status_idx" ON "ClientDevice"("nodeId", "status");
CREATE INDEX "ClientDevice_poolId_status_idx" ON "ClientDevice"("poolId", "status");

ALTER TABLE "Account"
  ADD CONSTRAINT "Account_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "Client"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AuthSession"
  ADD CONSTRAINT "AuthSession_accountId_fkey"
  FOREIGN KEY ("accountId") REFERENCES "Account"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ClientDevice"
  ADD CONSTRAINT "ClientDevice_accountId_fkey"
  FOREIGN KEY ("accountId") REFERENCES "Account"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClientDevice"
  ADD CONSTRAINT "ClientDevice_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "Client"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ClientDevice"
  ADD CONSTRAINT "ClientDevice_nodeId_fkey"
  FOREIGN KEY ("nodeId") REFERENCES "VpnNode"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClientDevice"
  ADD CONSTRAINT "ClientDevice_poolId_fkey"
  FOREIGN KEY ("poolId") REFERENCES "IpPool"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;