"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Section = "provider" | "access" | "network" | "danger";

type PlatformSettings = {
  billingEmail: string;
  clientDeviceLimit: number;
  customerPortalEnabled: boolean;
  dnsServer: string;
  nodeStaleAfterSeconds: number;
  providerName: string;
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
    ["APP_ORIGIN", <span key="origin" className="stg2-mono">{config.appOrigin}</span>],
    ["API_BASE_URL", <span key="api" className="stg2-mono">{config.apiUrl}</span>],
    [
      "BTCPAY_SERVER_URL",
      config.btcpay ? (
        <span key="btcpay" className="stg2-mono">{config.btcpay}</span>
      ) : (
        <span key="btcpay" className="badge badge-yellow">Not configured</span>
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
            <label className="pf2-field-label" htmlFor="provider-name">Provider name</label>
            <input
              id="provider-name"
              className="input pf2-input"
              value={form.providerName}
              onChange={(event) => setForm({ ...form, providerName: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="support-email">Support email</label>
            <input
              id="support-email"
              className="input pf2-input"
              type="email"
              value={form.supportEmail}
              onChange={(event) => setForm({ ...form, supportEmail: event.target.value })}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="billing-email">Billing email</label>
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
            <label className="pf2-field-label" htmlFor="device-limit">Device limit per customer</label>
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
            <label className="pf2-field-label" htmlFor="portal-enabled">Customer portal</label>
            <p className="pf2-field-hint">Disabling it blocks customer profile and device endpoints.</p>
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

      <div className="alert alert-info" style={{ marginBottom: 16 }}>
        Customer tunnel IPs are still allocated by the control plane so addresses do not collide.
        Nodes report endpoint, capacity, and health; operators should not need a daily IP pool table.
      </div>

      <form className="pf2-form" onSubmit={save}>
        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
        <div className="grid-2" style={{ gap: 14 }}>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="dns-server">VPN DNS server</label>
            <p className="pf2-field-hint">Written into newly issued WireGuard configs.</p>
            <input
              id="dns-server"
              className="input pf2-input"
              value={dnsServer}
              onChange={(event) => setDnsServer(event.target.value)}
            />
          </div>
          <div className="pf2-field-group">
            <label className="pf2-field-label" htmlFor="stale-after">Node stale threshold</label>
            <p className="pf2-field-hint">Seconds without heartbeat before a node is marked stale.</p>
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
        <button type="button" className="btn btn-danger" disabled={busy} onClick={revokeCustomerSessions}>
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
          {section === "provider" && <ProviderSection config={liveConfig} onSettings={setSettings} />}
          {section === "access" && <AccessSection settings={settings} onSettings={setSettings} />}
          {section === "network" && <NetworkSection settings={settings} onSettings={setSettings} />}
          {section === "danger" && <DangerSection />}
        </div>
      </div>
    </div>
  );
}
