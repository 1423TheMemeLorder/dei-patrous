import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { z } from "zod";

import { env } from "../../lib/env.js";

const settingsSchema = z.object({
  billingEmail: z.string().email(),
  clientDeviceLimit: z.number().int().min(1).max(25),
  customerPortalEnabled: z.boolean(),
  dnsServer: z.string().trim().min(3).max(80),
  ldapBaseDn: z.string().trim().max(240),
  ldapBindDn: z.string().trim().max(240),
  ldapEnabled: z.boolean(),
  ldapImportGroup: z.string().trim().max(160),
  ldapUrl: z.string().trim().max(240),
  ldapUserFilter: z.string().trim().min(1).max(240),
  loginPageAsLandingPage: z.boolean(),
  nodeStaleAfterSeconds: z.number().int().min(30).max(900),
  providerName: z.string().trim().min(2).max(80),
  publicLandingPageEnabled: z.boolean(),
  supportEmail: z.string().email(),
});

export const settingsPatchSchema = settingsSchema.partial();

export type PlatformSettings = z.infer<typeof settingsSchema>;
type PlatformSettingsPatch = {
  [Key in keyof PlatformSettings]?: PlatformSettings[Key] | undefined;
};

const settingsPath = resolve(
  process.cwd(),
  process.env.PLATFORM_SETTINGS_FILE ?? ".data/platform-settings.json",
);

const defaultSettings: PlatformSettings = {
  billingEmail: process.env.BILLING_EMAIL ?? "billing@example.com",
  clientDeviceLimit: env.CLIENT_DEVICE_LIMIT,
  customerPortalEnabled: true,
  dnsServer: process.env.DEFAULT_DNS_SERVER ?? "1.1.1.1",
  ldapBaseDn: process.env.LDAP_BASE_DN ?? "",
  ldapBindDn: process.env.LDAP_BIND_DN ?? "",
  ldapEnabled: process.env.LDAP_ENABLED === "true",
  ldapImportGroup: process.env.LDAP_IMPORT_GROUP ?? "",
  ldapUrl: process.env.LDAP_URL ?? "",
  ldapUserFilter: process.env.LDAP_USER_FILTER ?? "(objectClass=person)",
  loginPageAsLandingPage: process.env.LOGIN_PAGE_AS_LANDING_PAGE === "true",
  nodeStaleAfterSeconds: env.NODE_STALE_AFTER_SECONDS,
  providerName: process.env.PROVIDER_NAME ?? "Dei Patrous",
  publicLandingPageEnabled: process.env.PUBLIC_LANDING_PAGE_ENABLED !== "false",
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@example.com",
};

function normalizeSettings(value: unknown) {
  return settingsSchema.parse({
    ...defaultSettings,
    ...(typeof value === "object" && value !== null ? value : {}),
  });
}

export async function readPlatformSettings() {
  try {
    const file = await readFile(settingsPath, "utf8");
    return normalizeSettings(JSON.parse(file));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }

    return defaultSettings;
  }
}

export async function updatePlatformSettings(patch: PlatformSettingsPatch) {
  const current = await readPlatformSettings();
  const next = normalizeSettings({ ...current, ...patch });
  await mkdir(dirname(settingsPath), { recursive: true });
  await writeFile(settingsPath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return next;
}

export async function getClientDeviceLimit() {
  return (await readPlatformSettings()).clientDeviceLimit;
}

export async function getDefaultDnsServer() {
  return (await readPlatformSettings()).dnsServer;
}

export async function getNodeStaleAfterSeconds() {
  return (await readPlatformSettings()).nodeStaleAfterSeconds;
}
