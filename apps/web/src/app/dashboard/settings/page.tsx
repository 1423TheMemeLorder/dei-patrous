import type { Metadata } from "next";
import { requireSession } from "../../_lib/auth";
import { SettingsShell } from "./SettingsShell";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireSession("admin", "/sign-in");

  const config = {
    nodeEnv: process.env.NODE_ENV ?? "development",
    apiUrl: process.env.API_BASE_URL ?? "http://localhost:4000",
    appOrigin:
      process.env.NEXT_PUBLIC_APP_ORIGIN ?? process.env.APP_ORIGIN ?? "http://localhost:3000",
    btcpay: process.env.BTCPAY_SERVER_URL ?? null,
    sessionTtl: Number(process.env.SESSION_TTL_HOURS ?? 336),
    staleAfter: Number(process.env.NODE_STALE_AFTER_SECONDS ?? 90),
    clientDeviceLimit: Number(process.env.CLIENT_DEVICE_LIMIT ?? 3),
  };

  return <SettingsShell config={config} />;
}

