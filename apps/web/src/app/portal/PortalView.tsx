"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type ClientProfile = {
  client: {
    id: string;
    name: string;
    email: string;
    plan: string;
    status: string;
    region: string;
    accessEndsAt: string | null;
    devices: number;
  };
  deviceLimit: number;
};

type Device = {
  id: string;
  name: string;
  platform: string;
  status: string;
  ipv4Address: string;
  lastConfigIssuedAt: string | null;
  lastSeenAt: string | null;
  node: { city: string; countryCode: string; publicIp: string } | null;
};

const PLATFORMS = [
  { value: "macos", label: "macOS" },
  { value: "windows", label: "Windows" },
  { value: "ios", label: "iOS" },
  { value: "android", label: "Android" },
  { value: "linux", label: "Linux" },
  { value: "router", label: "Router" },
];

function flagEmoji(cc: string) {
  if (!cc || cc.length !== 2) return "🌐";
  return cc
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e0 + c.charCodeAt(0) - 65))
    .join("");
}

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function timeAgo(iso: string | null) {
  if (!iso) return "Never";
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function platformIcon(platform: string) {
  const icons: Record<string, string> = {
    macos: "🍎",
    windows: "🪟",
    ios: "📱",
    android: "🤖",
    linux: "🐧",
    router: "🔀",
  };
  return icons[platform] ?? "💻";
}

export default function PortalView({
  profile,
  devices,
  accountName,
}: {
  profile: ClientProfile | null;
  devices: Device[];
  accountName: string;
}) {
  const router = useRouter();
  const [deviceName, setDeviceName] = useState("");
  const [platform, setPlatform] = useState("macos");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revoking, setRevoking] = useState<string | null>(null);

  const client = profile?.client;
  const deviceLimit = profile?.deviceLimit ?? 5;
  const activeDevices = devices.filter((d) => d.status === "active");
  const canIssue = activeDevices.length < deviceLimit;

  async function handleSignOut() {
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.push("/sign-in");
  }

  async function handleIssueDevice(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/portal/devices", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: deviceName, platform }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setError(d.error ?? "Failed to issue device.");
        return;
      }
      const blob = await res.blob();
      const deviceId = res.headers.get("x-device-id") ?? "device";
      const filename = `${deviceName.replace(/\s+/g, "-").toLowerCase()}-${platform}.conf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setDeviceName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(deviceId: string, deviceName: string) {
    if (!confirm(`Revoke "${deviceName}"? This cannot be undone.`)) return;
    setRevoking(deviceId);
    try {
      await fetch(`/api/portal/devices/${deviceId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "revoke" }),
      });
      router.refresh();
    } finally {
      setRevoking(null);
    }
  }

  return (
    <div className="portal-page">
      {/* Nav */}
      <nav className="portal-nav">
        <div className="portal-nav-brand">
          <div className="portal-nav-logo">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              role="img"
              aria-label="dei-patrous logo"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <span className="portal-nav-name">dei-patrous</span>
        </div>
        <div className="portal-nav-spacer" />
        <span className="portal-nav-user">{accountName}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
          Sign out
        </button>
      </nav>

      <div className="portal-content">
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "var(--text-1)",
              letterSpacing: "-0.02em",
              marginBottom: 6,
            }}
          >
            Welcome back{client?.name ? `, ${client.name.split(" ")[0]}` : ""}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {client?.status === "active" ? (
              <span className="badge badge-green">Active</span>
            ) : (
              <span className="badge badge-red">Suspended</span>
            )}
            {client?.plan === "pro" && <span className="badge badge-accent">Pro</span>}
            {client?.plan === "enterprise" && (
              <span className="badge badge-purple">Enterprise</span>
            )}
            {client?.plan === "free" && <span className="badge badge-gray">Free</span>}
            {client?.region && (
              <span className="badge badge-gray">
                {flagEmoji(client.region)} {client.region.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <div className="stat-card">
            <div className="stat-label">Account status</div>
            <div
              className="stat-value"
              style={{
                fontSize: 20,
                color: client?.status === "active" ? "var(--green)" : "var(--red)",
              }}
            >
              {client?.status === "active" ? "Active" : "Suspended"}
            </div>
            {client?.accessEndsAt && (
              <div className="stat-sub">Access until {fmtDate(client.accessEndsAt)}</div>
            )}
          </div>
          <div className="stat-card">
            <div className="stat-label">Devices</div>
            <div className="stat-value">
              {activeDevices.length}
              <span style={{ fontSize: 16, color: "var(--text-3)", fontWeight: 400 }}>
                /{deviceLimit}
              </span>
            </div>
            <div className="stat-sub">
              {canIssue
                ? `${deviceLimit - activeDevices.length} slot${deviceLimit - activeDevices.length !== 1 ? "s" : ""} available`
                : "Limit reached"}
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 24 }}>
          {/* Issue device */}
          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-title">Add a new device</div>
                <div className="card-sub">Download a WireGuard config file</div>
              </div>
            </div>
            <div className="card-body">
              {!canIssue ? (
                <div className="alert alert-warn">
                  You&apos;ve reached your device limit ({deviceLimit}). Revoke an existing device
                  to add a new one.
                </div>
              ) : (
                <form onSubmit={handleIssueDevice}>
                  {error && <div className="alert alert-error">{error}</div>}
                  <div className="form-field">
                    <label className="form-label" htmlFor="device-name">
                      Device name
                    </label>
                    <input
                      id="device-name"
                      className="input w-full"
                      placeholder="e.g. MacBook Pro, iPhone 15"
                      value={deviceName}
                      onChange={(e) => setDeviceName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={80}
                      disabled={busy}
                    />
                  </div>
                  <div className="form-field" style={{ marginBottom: 20 }}>
                    <label className="form-label" htmlFor="device-platform">
                      Platform
                    </label>
                    <select
                      id="device-platform"
                      className="select w-full"
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value)}
                      disabled={busy}
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                    {busy ? "Generating…" : "Download WireGuard config"}
                  </button>
                  <div className="form-hint" style={{ textAlign: "center", marginTop: 8 }}>
                    Import the downloaded{" "}
                    <code style={{ fontFamily: "var(--font-mono)", fontSize: 11.5 }}>.conf</code>{" "}
                    file into WireGuard
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Account info */}
          <div className="card">
            <div className="card-hdr">
              <div className="card-title">Account info</div>
            </div>
            <div className="card-body">
              <div className="kv-list">
                <div className="kv-row">
                  <span className="kv-key">Name</span>
                  <span className="kv-val">{client?.name ?? "—"}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Email</span>
                  <span className="kv-val" style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>
                    {client?.email ?? "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Plan</span>
                  <span className="kv-val" style={{ textTransform: "capitalize" }}>
                    {client?.plan ?? "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Access until</span>
                  <span className="kv-val">{fmtDate(client?.accessEndsAt ?? null)}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Region</span>
                  <span className="kv-val">
                    {client?.region
                      ? `${flagEmoji(client.region)} ${client.region.toUpperCase()}`
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Device list */}
        <div className="card">
          <div className="card-hdr">
            <div className="card-title">My devices</div>
            <span className="badge badge-gray">{devices.length} total</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Status</th>
                  <th>IP Address</th>
                  <th>Exit node</th>
                  <th>Config issued</th>
                  <th>Last seen</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {devices.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">
                        <div className="empty-title">No devices yet</div>
                        <div className="empty-sub">Add your first device above to get started</div>
                      </div>
                    </td>
                  </tr>
                )}
                {devices.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 18 }}>{platformIcon(d.platform)}</span>
                        <div>
                          <div className="td-primary">{d.name}</div>
                          <div
                            style={{
                              fontSize: 11.5,
                              color: "var(--text-3)",
                              textTransform: "capitalize",
                            }}
                          >
                            {d.platform}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {d.status === "active" && <span className="badge badge-green">Active</span>}
                      {d.status === "revoked" && <span className="badge badge-red">Revoked</span>}
                      {d.status === "disabled" && (
                        <span className="badge badge-gray">Disabled</span>
                      )}
                    </td>
                    <td className="td-mono">{d.ipv4Address}</td>
                    <td className="td-muted">
                      {d.node ? `${flagEmoji(d.node.countryCode)} ${d.node.city}` : "—"}
                    </td>
                    <td className="td-muted">{fmtDate(d.lastConfigIssuedAt)}</td>
                    <td className="td-muted">{timeAgo(d.lastSeenAt)}</td>
                    <td className="td-actions">
                      {d.status === "active" && (
                        <button
                          type="button"
                          className="btn btn-danger btn-xs"
                          onClick={() => handleRevoke(d.id, d.name)}
                          disabled={revoking === d.id}
                        >
                          {revoking === d.id ? "Revoking…" : "Revoke"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
