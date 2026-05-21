import type { Metadata } from "next";
import { apiFetchJson, requireSession } from "../../_lib/auth";
import { SettingsShell } from "./SettingsShell";

export const metadata: Metadata = { title: "Settings" };

type PlatformSettings = {
  billingEmail: string;
  clientDeviceLimit: number;
  customerPortalEnabled: boolean;
  dnsServer: string;
  ldapBaseDn: string;
  ldapBindDn: string;
  ldapEnabled: boolean;
  ldapImportGroup: string;
  ldapUrl: string;
  ldapUserFilter: string;
  loginPageAsLandingPage: boolean;
  nodeStaleAfterSeconds: number;
  providerName: string;
  publicLandingPageEnabled: boolean;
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
      ldapBaseDn: process.env.LDAP_BASE_DN ?? "",
      ldapBindDn: process.env.LDAP_BIND_DN ?? "",
      ldapEnabled: process.env.LDAP_ENABLED === "true",
      ldapImportGroup: process.env.LDAP_IMPORT_GROUP ?? "",
      ldapUrl: process.env.LDAP_URL ?? "",
      ldapUserFilter: process.env.LDAP_USER_FILTER ?? "(objectClass=person)",
      loginPageAsLandingPage: process.env.LOGIN_PAGE_AS_LANDING_PAGE === "true",
      nodeStaleAfterSeconds: Number(process.env.NODE_STALE_AFTER_SECONDS ?? 90),
      providerName: process.env.PROVIDER_NAME ?? "Dei Patrous",
      publicLandingPageEnabled: process.env.PUBLIC_LANDING_PAGE_ENABLED !== "false",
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
