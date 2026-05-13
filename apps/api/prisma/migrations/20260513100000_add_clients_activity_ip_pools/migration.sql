CREATE TABLE "Client" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "plan" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "region" TEXT NOT NULL,
  "devices" INTEGER NOT NULL DEFAULT 0,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ActivityEvent" (
  "id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "nodeLabel" TEXT,
  "clientEmail" TEXT,
  "sourceIp" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ActivityEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IpPool" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "cidr" TEXT NOT NULL,
  "gateway" TEXT NOT NULL,
  "countryCode" VARCHAR(2) NOT NULL,
  "region" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "assignedIps" INTEGER NOT NULL DEFAULT 0,
  "totalIps" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "IpPool_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Client_email_key" ON "Client"("email");
CREATE INDEX "Client_plan_idx" ON "Client"("plan");
CREATE INDEX "Client_status_idx" ON "Client"("status");
CREATE INDEX "ActivityEvent_type_idx" ON "ActivityEvent"("type");
CREATE INDEX "ActivityEvent_severity_idx" ON "ActivityEvent"("severity");
CREATE INDEX "ActivityEvent_createdAt_idx" ON "ActivityEvent"("createdAt");
CREATE INDEX "IpPool_countryCode_idx" ON "IpPool"("countryCode");
CREATE INDEX "IpPool_status_idx" ON "IpPool"("status");
