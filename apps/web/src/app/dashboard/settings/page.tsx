import type { Metadata } from "next";
import { apiFetchJson, requireSession } from "../../_lib/auth";
import { SettingsShell } from "./SettingsShell";

export const metadata: Metadata = { title: "Settings" };

type PlatformSettings = {
  billingEmail: string;
  clientDeviceLimit: number;
  customerPortalEnabled: boolean;
  dnsServer: string;
  nodeStaleAfterSeconds: number;
  providerName: string;
  supportEmail: string;
};

export default async function SettingsPage() {
  await requireSession("admin", "/sign-in");
  const settingsData = await apiFetchJson<{ settings: PlatformSettings }>("/settings", {
    settings: {
      billingEmail: process.env.BILLING_EMAIL ?? "billing@example.com",
      clientDeviceLimit: Number(process.env.CLIENT_DEVICE_LIMIT ?? 3),
      customerPortalEnabled: true,
      dnsServer: process.env.DEFAULT_DNS_SERVER ?? "1.1.1.1",
      nodeStaleAfterSeconds: Number(process.env.NODE_STALE_AFTER_SECONDS ?? 90),
      providerName: process.env.PROVIDER_NAME ?? "Dei Patrous",
      supportEmail: process.env.SUPPORT_EMAIL ?? "support@example.com",
    },
  });

  const config = {
    nodeEnv: process.env.NODE_ENV ?? "development",
    apiUrl: process.env.API_BASE_URL ?? "http://localhost:4000",
    appOrigin:
      process.env.NEXT_PUBLIC_APP_ORIGIN ?? process.env.APP_ORIGIN ?? "http://localhost:3000",
    btcpay: process.env.BTCPAY_SERVER_URL ?? null,
    sessionTtl: Number(process.env.SESSION_TTL_HOURS ?? 336),
    staleAfter: Number(process.env.NODE_STALE_AFTER_SECONDS ?? 90),
    clientDeviceLimit: Number(process.env.CLIENT_DEVICE_LIMIT ?? 3),
    settings: settingsData.settings,
  };

  return <SettingsShell config={config} />;
}

