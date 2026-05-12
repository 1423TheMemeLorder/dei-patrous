import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_ORIGIN: z.string().url().default("http://localhost:3000"),
  CONTROL_PLANE_PUBLIC_URL: z.string().url().default("http://localhost:4000"),
  DATABASE_URL: z.string().min(1),
  BTCPAY_SERVER_URL: z.string().url().optional(),
  NODE_STALE_AFTER_SECONDS: z.coerce.number().int().positive().default(90),
});

export const env = envSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  PORT: process.env.PORT,
  APP_ORIGIN: process.env.APP_ORIGIN,
  CONTROL_PLANE_PUBLIC_URL: process.env.CONTROL_PLANE_PUBLIC_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  BTCPAY_SERVER_URL: process.env.BTCPAY_SERVER_URL,
  NODE_STALE_AFTER_SECONDS: process.env.NODE_STALE_AFTER_SECONDS,
});
