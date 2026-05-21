"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Section = "provider" | "access" | "network" | "ldap" | "danger";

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

interface Config {
  nodeEnv: string;
  apiUrl: string;
  appOrigin: string;
  btcpay: string | null;
  sessionTtl: number;
  staleAfter: number;
  clientDeviceLimit: number;
  settings: PlatformSettings;
}

function EnvBadge({ value }: { value: string }) {
  const cls =
    value === "production"
      ? "badge badge-green"
      : value === "development"
        ? "badge badge-blue"
        : "badge badge-yellow";
  return <span className={cls}>{value}</span>;
}

function SaveButton({ busy, label = "Save changes" }: { busy: boolean; label?: string }) {
  return (
    <button type="submit" className="btn btn-primary" disabled={busy}>
      {busy ? "Saving..." : label}
    </button>
  );
}

function NavItem({
  id,
  active,
  onClick,
  children,
}: {
  id: Section;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`stg2-nav-item${active ? " stg2-nav-item--active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </button>
  );
}

function RuntimeTable({ config }: { config: Config }) {
  const rows = [
    ["ENVIRONMENT", <EnvBadge key="env" value={config.nodeEnv} />],
    [
      "APP_ORIGIN",
      <span key="origin" className="stg2-mono">
        {config.appOrigin}
      </span>,
    ],
    [
      "API_BASE_URL",
      <span key="api" className="stg2-mono">
        {config.apiUrl}
      </span>,
    ],
    [
      "BTCPAY_SERVER_URL",
      config.btcpay ? (
        <span key="btcpay" className="stg2-mono">
          {config.btcpay}
        </span>
      ) : (
        <span key="btcpay" className="badge badge-yellow">
          Not configured
        </span>
      ),
    ],
  ] as const;

  return (
    <div className="stg2-endpoint-table" style={{ marginTop: 18 }}>
      {rows.map(([key, value]) => (
        <div key={key} className="stg2-endpoint-row">
          <div className="stg2-endpoint-left">
            <span className="dot dot-blue" />
            <span className="stg2-endpoint-key">{key}</span>
          </div>
          <div className="stg2-endpoint-val">{value}</div>
        </div>
      ))}
    </div>
  );
}

function ProviderSection({
  config,
  onSettings,
}: {
  config: Config;
  onSettings: (settings: PlatformSettings) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState(config.settings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          billingEmail: form.billingEmail,
          providerName: form.providerName,
          supportEmail: form.supportEmail,
        }),
      });
      const payload = (await response.json()) as { settings?: PlatformSettings; error?: string };
      if (!response.ok || !payload.settings) {
        setMessage({ type: "error", text: payload.error ?? "Settings update failed." });
        return;
      }
      onSettings(payload.settings);
      setForm(payload.settings);
      setMessage({ type: "success", text: "Provider details saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stg2-section">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--blue" />
        <div>
          <div className="stg2-section-title">Provider identity</div>
          <div className="stg2-section-sub">Brand, support, billing, and runtime endpoints</div>
        </div>
      </div>

      <form className="pf2-form" onSubmit={save}>
        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
        <div className="grid-2" style={{ gap: 14 }}>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="provider-name">
              Provider name
            </label>
            <input
              id="provider-name"
              className="input pf2-input"
              value={form.providerName}
              onChange={(event) => setForm({ ...form, providerName: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="support-email">
              Support email
            </label>
            <input
              id="support-email"
              className="input pf2-input"
              type="email"
              value={form.supportEmail}
              onChange={(event) => setForm({ ...form, supportEmail: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="billing-email">
              Billing email
            </label>
            <input
              id="billing-email"
              className="input pf2-input"
              type="email"
              value={form.billingEmail}
              onChange={(event) => setForm({ ...form, billingEmail: event.target.value })}
            />
          </div>
        </div>
        <div className="pf2-form-footer">
          <SaveButton busy={busy} />
        </div>
      </form>

      <RuntimeTable config={config} />
    </div>
  );
}

function AccessSection({
  settings,
  onSettings,
}: {
  settings: PlatformSettings;
  onSettings: (settings: PlatformSettings) => void;
}) {
  const router = useRouter();
  const [deviceLimit, setDeviceLimit] = useState(String(settings.clientDeviceLimit));
  const [portalEnabled, setPortalEnabled] = useState(settings.customerPortalEnabled);
  const [landingEnabled, setLandingEnabled] = useState(settings.publicLandingPageEnabled);
  const [loginAsLanding, setLoginAsLanding] = useState(settings.loginPageAsLandingPage);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          clientDeviceLimit: Number(deviceLimit),
          customerPortalEnabled: portalEnabled,
          loginPageAsLandingPage: loginAsLanding,
          publicLandingPageEnabled: landingEnabled,
        }),
      });
      const payload = (await response.json()) as { settings?: PlatformSettings; error?: string };
      if (!response.ok || !payload.settings) {
        setMessage({ type: "error", text: payload.error ?? "Access policy update failed." });
        return;
      }
      onSettings(payload.settings);
      setDeviceLimit(String(payload.settings.clientDeviceLimit));
      setPortalEnabled(payload.settings.customerPortalEnabled);
      setLandingEnabled(payload.settings.publicLandingPageEnabled);
      setLoginAsLanding(payload.settings.loginPageAsLandingPage);
      setMessage({ type: "success", text: "Access policy saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stg2-section">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--purple" />
        <div>
          <div className="stg2-section-title">Customer access</div>
          <div className="stg2-section-sub">Controls that affect real customer portal behavior</div>
        </div>
      </div>

      <form className="pf2-form" onSubmit={save}>
        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
        <div className="grid-2" style={{ gap: 14 }}>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="landing-enabled">
              Public landing page
            </label>
            <p className="pf2-field-hint">
              Shows the marketing banner at /. Disable it to send visitors to sign in.
            </p>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <input
                id="landing-enabled"
                type="checkbox"
                checked={landingEnabled}
                onChange={(event) => setLandingEnabled(event.target.checked)}
              />
              <span className={landingEnabled ? "badge badge-green" : "badge badge-gray"}>
                {landingEnabled ? "Enabled" : "Disabled"}
              </span>
            </label>
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="login-as-landing">
              Login page as homepage
            </label>
            <p className="pf2-field-hint">
              Sends / directly to the sign-in page while keeping the portal login available.
            </p>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <input
                id="login-as-landing"
                type="checkbox"
                checked={loginAsLanding}
                onChange={(event) => setLoginAsLanding(event.target.checked)}
              />
              <span className={loginAsLanding ? "badge badge-blue" : "badge badge-gray"}>
                {loginAsLanding ? "Login first" : "Marketing first"}
              </span>
            </label>
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="device-limit">
              Device limit per customer
            </label>
            <p className="pf2-field-hint">Applies when customers issue new WireGuard profiles.</p>
            <input
              id="device-limit"
              className="input pf2-input"
              min={1}
              max={25}
              type="number"
              value={deviceLimit}
              onChange={(event) => setDeviceLimit(event.target.value)}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="portal-enabled">
              Customer portal
            </label>
            <p className="pf2-field-hint">
              Disabling it blocks customer profile and device endpoints.
            </p>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <input
                id="portal-enabled"
                type="checkbox"
                checked={portalEnabled}
                onChange={(event) => setPortalEnabled(event.target.checked)}
              />
              <span className={portalEnabled ? "badge badge-green" : "badge badge-red"}>
                {portalEnabled ? "Enabled" : "Disabled"}
              </span>
            </label>
          </div>
        </div>
        <div className="pf2-form-footer">
          <SaveButton busy={busy} />
        </div>
      </form>
    </div>
  );
}

function NetworkSection({
  settings,
  onSettings,
}: {
  settings: PlatformSettings;
  onSettings: (settings: PlatformSettings) => void;
}) {
  const router = useRouter();
  const [dnsServer, setDnsServer] = useState(settings.dnsServer);
  const [staleAfter, setStaleAfter] = useState(String(settings.nodeStaleAfterSeconds));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          dnsServer,
          nodeStaleAfterSeconds: Number(staleAfter),
        }),
      });
      const payload = (await response.json()) as { settings?: PlatformSettings; error?: string };
      if (!response.ok || !payload.settings) {
        setMessage({ type: "error", text: payload.error ?? "Network policy update failed." });
        return;
      }
      onSettings(payload.settings);
      setDnsServer(payload.settings.dnsServer);
      setStaleAfter(String(payload.settings.nodeStaleAfterSeconds));
      setMessage({ type: "success", text: "Network policy saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stg2-section">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--blue" />
        <div>
          <div className="stg2-section-title">Network policy</div>
          <div className="stg2-section-sub">WireGuard defaults and node health thresholds</div>
        </div>
      </div>

      <form className="pf2-form" onSubmit={save}>
        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
        <div className="grid-2" style={{ gap: 14 }}>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="dns-server">
              VPN DNS server
            </label>
            <p className="pf2-field-hint">Written into newly issued WireGuard configs.</p>
            <input
              id="dns-server"
              className="input pf2-input"
              value={dnsServer}
              onChange={(event) => setDnsServer(event.target.value)}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="stale-after">
              Node stale threshold
            </label>
            <p className="pf2-field-hint">
              Seconds without heartbeat before a node is marked stale.
            </p>
            <input
              id="stale-after"
              className="input pf2-input"
              min={30}
              max={900}
              type="number"
              value={staleAfter}
              onChange={(event) => setStaleAfter(event.target.value)}
            />
          </div>
        </div>
        <div className="pf2-form-footer">
          <SaveButton busy={busy} />
        </div>
      </form>
    </div>
  );
}

function LdapSection({
  settings,
  onSettings,
}: {
  settings: PlatformSettings;
  onSettings: (settings: PlatformSettings) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ldapBaseDn: form.ldapBaseDn,
          ldapBindDn: form.ldapBindDn,
          ldapEnabled: form.ldapEnabled,
          ldapImportGroup: form.ldapImportGroup,
          ldapUrl: form.ldapUrl,
          ldapUserFilter: form.ldapUserFilter,
        }),
      });
      const payload = (await response.json()) as { settings?: PlatformSettings; error?: string };
      if (!response.ok || !payload.settings) {
        setMessage({ type: "error", text: payload.error ?? "LDAP settings update failed." });
        return;
      }
      onSettings(payload.settings);
      setForm(payload.settings);
      setMessage({ type: "success", text: "LDAP import settings saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stg2-section">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--purple" />
        <div>
          <div className="stg2-section-title">LDAP imports</div>
          <div className="stg2-section-sub">Directory connection used when importing customers</div>
        </div>
      </div>

      <form className="pf2-form" onSubmit={save}>
        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
        <div className="grid-2" style={{ gap: 14 }}>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="ldap-enabled">
              LDAP import
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <input
                id="ldap-enabled"
                type="checkbox"
                checked={form.ldapEnabled}
                onChange={(event) => setForm({ ...form, ldapEnabled: event.target.checked })}
              />
              <span className={form.ldapEnabled ? "badge badge-green" : "badge badge-gray"}>
                {form.ldapEnabled ? "Enabled" : "Disabled"}
              </span>
            </label>
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="ldap-url">
              LDAP URL
            </label>
            <input
              id="ldap-url"
              className="input pf2-input"
              placeholder="ldaps://directory.example.com"
              value={form.ldapUrl}
              onChange={(event) => setForm({ ...form, ldapUrl: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="ldap-base-dn">
              Base DN
            </label>
            <input
              id="ldap-base-dn"
              className="input pf2-input"
              placeholder="dc=example,dc=com"
              value={form.ldapBaseDn}
              onChange={(event) => setForm({ ...form, ldapBaseDn: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="ldap-bind-dn">
              Bind DN
            </label>
            <input
              id="ldap-bind-dn"
              className="input pf2-input"
              placeholder="cn=vpn-import,ou=service,dc=example,dc=com"
              value={form.ldapBindDn}
              onChange={(event) => setForm({ ...form, ldapBindDn: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="ldap-user-filter">
              User filter
            </label>
            <input
              id="ldap-user-filter"
              className="input pf2-input"
              value={form.ldapUserFilter}
              onChange={(event) => setForm({ ...form, ldapUserFilter: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="ldap-group">
              Import group
            </label>
            <input
              id="ldap-group"
              className="input pf2-input"
              placeholder="cn=vpn-customers,ou=groups,dc=example,dc=com"
              value={form.ldapImportGroup}
              onChange={(event) => setForm({ ...form, ldapImportGroup: event.target.value })}
            />
          </div>
        </div>
        <div className="pf2-form-footer">
          <SaveButton busy={busy} />
        </div>
      </form>
    </div>
  );
}

function DangerSection() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function revokeCustomerSessions() {
    if (!window.confirm("Revoke all active customer portal sessions?")) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/settings/sessions", { method: "POST" });
      const payload = (await response.json()) as { revoked?: number; error?: string };
      if (!response.ok) {
        setMessage({ type: "error", text: payload.error ?? "Session revocation failed." });
        return;
      }
      setMessage({ type: "success", text: `Revoked ${payload.revoked ?? 0} customer sessions.` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stg2-section stg2-section--danger">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--red" />
        <div>
          <div className="stg2-section-title stg2-section-title--red">Provider controls</div>
          <div className="stg2-section-sub">High-impact actions for live customer access</div>
        </div>
      </div>

      {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
      <div className="stg2-danger-action">
        <div className="stg2-danger-action-body">
          <div className="stg2-danger-action-title">Revoke customer sessions</div>
          <div className="stg2-danger-action-sub">
            Signs every customer out of the portal without touching admin sessions or VPN devices.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-danger"
          disabled={busy}
          onClick={revokeCustomerSessions}
        >
          {busy ? "Revoking..." : "Revoke customer sessions"}
        </button>
      </div>
    </div>
  );
}

export function SettingsShell({ config }: { config: Config }) {
  const [section, setSection] = useState<Section>("provider");
  const [settings, setSettings] = useState(config.settings);
  const liveConfig = { ...config, settings };

  const navItems: { id: Section; label: string }[] = [
    { id: "provider", label: "Provider" },
    { id: "access", label: "Access" },
    { id: "network", label: "Network" },
    { id: "ldap", label: "LDAP" },
    { id: "danger", label: "Controls" },
  ];

  return (
    <div className="app-content">
      <div className="stg2-page-hdr">
        <div className="stg2-page-title">Provider settings</div>
        <div className="stg2-page-sub">Control the VPN service customers actually touch</div>
      </div>

      <div className="stg2-layout">
        <nav className="stg2-nav" aria-label="Settings sections">
          <div className="stg2-nav-label">Sections</div>
          {navItems.map(({ id, label }) => (
            <NavItem key={id} id={id} active={section === id} onClick={() => setSection(id)}>
              <span className="stg2-nav-label-text">{label}</span>
              {id === "danger" && <span className="stg2-nav-danger-dot" aria-hidden="true" />}
            </NavItem>
          ))}
        </nav>

        <div className="stg2-panel">
          {section === "provider" && (
            <ProviderSection config={liveConfig} onSettings={setSettings} />
          )}
          {section === "access" && <AccessSection settings={settings} onSettings={setSettings} />}
          {section === "network" && <NetworkSection settings={settings} onSettings={setSettings} />}
          {section === "ldap" && <LdapSection settings={settings} onSettings={setSettings} />}
          {section === "danger" && <DangerSection />}
        </div>
      </div>
    </div>
  );
}
