import type { Prisma, PrismaClient } from "@prisma/client";

type DbClient = Prisma.TransactionClient | PrismaClient;

type ActivityLogInput = {
  type: string;
  severity: string;
  message: string;
  nodeLabel?: string | null;
  clientEmail?: string | null;
  sourceIp?: string | null;
};

export async function logActivityEvent(db: DbClient, input: ActivityLogInput) {
  return db.activityEvent.create({
    data: {
      clientEmail: input.clientEmail ?? null,
      message: input.message,
      nodeLabel: input.nodeLabel ?? null,
      severity: input.severity,
      sourceIp: input.sourceIp ?? null,
      type: input.type,
    },
  });
}
