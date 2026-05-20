"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { BrandMark, BRAND_NAME } from "../components/Brand";
import { ConfirmModal } from "../components/ConfirmModal";
import { Table, Td, Th, TableEmpty, Tr } from "../components/Table";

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
  if (!cc || cc.length !== 2) return "VPN";
  return cc
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e0 + c.charCodeAt(0) - 65))
    .join("");
}

function fmtDate(iso: string | null) {
  if (!iso) return "-";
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
    macos: "Mac",
    windows: "Win",
    ios: "iOS",
    android: "And",
    linux: "Lin",
    router: "RTR",
  };
  return icons[platform] ?? "VPN";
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
  const [revokeTarget, setRevokeTarget] = useState<{ id: string; name: string } | null>(null);

  const client = profile?.client;
  const deviceLimit = profile?.deviceLimit ?? 3;
  const activeDevices = devices.filter((d) => d.status === "active");
  const canIssue = activeDevices.length < deviceLimit;
  const activeExitNodes = new Set(
    activeDevices
      .map((device) => device.node?.city)
      .filter((city): city is string => Boolean(city)),
  );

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
    setRevokeTarget({ id: deviceId, name: deviceName });
  }

  async function confirmRevoke() {
    if (!revokeTarget) return;
    const { id } = revokeTarget;
    setRevokeTarget(null);
    setRevoking(id);
    try {
      await fetch(`/api/portal/devices/${id}`, {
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
      <ConfirmModal
        open={revokeTarget !== null}
        title="Revoke device"
        message={revokeTarget ? `Revoke "${revokeTarget.name}"? This cannot be undone.` : ""}
        confirmLabel="Revoke"
        variant="danger"
        onConfirm={confirmRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
      {/* Nav */}
      <nav className="portal-nav">
        <div className="portal-nav-brand">
          <div className="portal-nav-logo">
            <BrandMark size={14} label={`${BRAND_NAME} logo`} />
          </div>
          <span className="portal-nav-name">{BRAND_NAME}</span>
        </div>
        <div className="portal-nav-spacer" />
        <span className="nav-user-chip">{accountName}</span>
        <button type="button" className="nav-utility nav-utility--danger" onClick={handleSignOut}>
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"
              clipRule="evenodd"
            />
          </svg>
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
            VPN access{client?.name ? ` for ${client.name.split(" ")[0]}` : ""}
          </div>
          <div style={{ color: "var(--text-3)", fontSize: 13, marginBottom: 12 }}>
            Manage your WireGuard profiles, assigned VPN IPs, and device access.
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
            <div className="stat-label">Active devices</div>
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
          <div className="stat-card">
            <div className="stat-label">Exit nodes</div>
            <div className="stat-value">{activeExitNodes.size}</div>
            <div className="stat-sub">
              {activeExitNodes.size > 0
                ? Array.from(activeExitNodes).slice(0, 2).join(", ")
                : "No active tunnel assigned"}
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 24 }}>
          {/* Issue device */}
          <div className="card">
            <div className="card-hdr">
              <div>
                <div className="card-title">Add a VPN device</div>
                <div className="card-sub">Issue a unique WireGuard profile</div>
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
                  <div className="alert alert-info" style={{ marginBottom: 14 }}>
                    Each device receives its own private config and can be revoked independently.
                  </div>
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
                    {busy ? "Generating..." : "Download WireGuard config"}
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
                  <span className="kv-val">{client?.name ?? "-"}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Email</span>
                  <span className="kv-val" style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>
                    {client?.email ?? "-"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Plan</span>
                  <span className="kv-val" style={{ textTransform: "capitalize" }}>
                    {client?.plan ?? "-"}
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
                      : "-"}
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
          <Table>
            <thead>
              <tr>
                <Th>Device</Th>
                <Th>Status</Th>
                <Th>VPN IP</Th>
                <Th>Exit node</Th>
                <Th>Config issued</Th>
                <Th>Last seen</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {devices.length === 0 && (
                <TableEmpty
                  colSpan={7}
                  title="No devices yet"
                  sub="Add your first device above to get started"
                />
              )}
              {devices.map((d) => (
                <Tr key={d.id}>
                  <Td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="platform-chip">{platformIcon(d.platform)}</span>
                      <div>
                        <div className="tbl-td--primary">{d.name}</div>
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
                  </Td>
                  <Td>
                    {d.status === "active" && <span className="badge badge-green">Active</span>}
                    {d.status === "revoked" && <span className="badge badge-red">Revoked</span>}
                    {d.status === "disabled" && (
                      <span className="badge badge-gray">Disabled</span>
                    )}
                  </Td>
                  <Td variant="mono">{d.ipv4Address}</Td>
                  <Td variant="muted">
                    {d.node ? `${flagEmoji(d.node.countryCode)} ${d.node.city}` : "-"}
                  </Td>
                  <Td variant="muted">{fmtDate(d.lastConfigIssuedAt)}</Td>
                  <Td variant="muted">{timeAgo(d.lastSeenAt)}</Td>
                  <Td variant="actions">
                    {d.status === "active" && (
                      <button
                        type="button"
                        className="btn btn-danger btn-xs"
                        onClick={() => handleRevoke(d.id, d.name)}
                        disabled={revoking === d.id}
                      >
                        {revoking === d.id ? "Revoking..." : "Revoke"}
                      </button>
                    )}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </div>
  );
}
