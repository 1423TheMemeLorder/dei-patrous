"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { MutationActionButton, TableActions } from "../dashboard/components/TableActions";

type PortalClient = {
  accessEndsAt: string | null;
  devices: number;
  email: string;
  id: string;
  name: string;
  plan: string;
  region: string;
  status: string;
};

type PortalDevice = {
  createdAt: string;
  id: string;
  ipv4Address: string;
  lastConfigIssuedAt: string | null;
  lastSeenAt: string | null;
  name: string;
  node: {
    city: string;
    countryCode: string;
    hostname: string;
    publicIp: string;
  } | null;
  platform: string;
  pool: {
    cidr: string;
    name: string;
  } | null;
  publicKeyPreview: string;
  status: string;
};

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export default function PortalView({
  client,
  deviceLimit,
  devices,
}: {
  client: PortalClient;
  deviceLimit: number;
  devices: PortalDevice[];
}) {
  const router = useRouter();
  const [name, setName] = useState("MacBook Pro");
  const [platform, setPlatform] = useState("macos");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function issueDevice() {
    if (busy) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/portal/devices", {
        body: JSON.stringify({ name, platform }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setError(payload.error ?? "Device issuance failed.");
        return;
      }

      const disposition = response.headers.get("content-disposition") ?? "attachment; filename=dei-patrous.conf";
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const fileName = match?.[1] ?? "dei-patrous.conf";
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="p-body">
      {/* Header */}
      <div className="p-header">
        <span className="p-eyebrow">Customer portal</span>
        <div className="p-header-top">
          <div>
            <h1>{client.name}</h1>
            <p>Manage active VPN devices, download fresh WireGuard configs, and verify that your service access is still live.</p>
          </div>
        </div>
        <div className="p-header-badges">
          <span className={`p-status ${client.status}`}>{client.status}</span>
          <span className={`p-plan-badge ${client.plan}`}>{client.plan} plan</span>
          <span className="p-status">{client.region}</span>
        </div>
      </div>

      {/* Stats + form row */}
      <div className="p-grid">
        {/* Left: service state */}
        <div className="p-card">
          <div className="p-card-head">
            <div>
              <h2>Service state</h2>
              <p>{client.email}</p>
            </div>
          </div>
          <div className="p-stats">
            <div className="p-stat">
              <span className="p-stat-label">Access</span>
              <span className="p-stat-value">{client.status}</span>
              <span className="p-stat-note">Suspended accounts cannot issue fresh VPN configs.</span>
            </div>
            <div className="p-stat">
              <span className="p-stat-label">Renews through</span>
              <span className="p-stat-value">{client.accessEndsAt ? new Date(client.accessEndsAt).toLocaleDateString("en-GB") : "No expiry"}</span>
              <span className="p-stat-note">Current entitlement window for config issuance.</span>
            </div>
            <div className="p-stat">
              <span className="p-stat-label">Provisioned</span>
              <span className="p-stat-value">{devices.filter((device) => device.status !== "revoked").length}/{deviceLimit}</span>
              <span className="p-stat-note">Revoke old devices before you hit your plan cap.</span>
            </div>
          </div>
        </div>

        {/* Right: issue form */}
        <div className="p-card">
          <div className="p-card-head">
            <div>
              <h2>Issue new device</h2>
              <p>Each download includes the private key once. Revoke and recreate to rotate.</p>
            </div>
          </div>
          <div className="p-card-body">
            <div className="p-form">
              <div className="p-field">
                <label htmlFor="device-name">Device name</label>
                <input id="device-name" onChange={(event) => setName(event.target.value)} value={name} />
              </div>
              <div className="p-field">
                <label htmlFor="device-platform">Platform</label>
                <div className="p-select-wrap">
                  <select
                    id="device-platform"
                    onChange={(event) => setPlatform(event.target.value)}
                    value={platform}
                  >
                    <option value="macos">macOS</option>
                    <option value="windows">Windows</option>
                    <option value="ios">iOS</option>
                    <option value="android">Android</option>
                    <option value="linux">Linux</option>
                    <option value="router">Router</option>
                  </select>
                </div>
              </div>
              {error ? <p className="p-note-error">{error}</p> : null}
              <button className="p-btn primary" disabled={busy} onClick={issueDevice} type="button">
                {busy ? "Issuing…" : "Issue and download config"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Device inventory */}
      <div className="p-card">
        <div className="p-card-head">
          <div>
            <h2>Device inventory</h2>
            <p>Revoked devices disappear from node peer exports and can no longer be used.</p>
          </div>
        </div>
        {devices.length === 0 ? (
          <div className="p-empty">
            <div className="p-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <rect x="2" y="3" width="20" height="14" rx="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
              </svg>
            </div>
            <strong>No devices yet</strong>
            <p>Issue your first WireGuard config above to get connected.</p>
          </div>
        ) : (
          <div className="p-table-wrap">
            <table className="p-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Assigned address</th>
                  <th>Exit node</th>
                  <th>Issued</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => (
                  <tr key={device.id}>
                    <td>
                      <span className="p-table-strong">{device.name}</span>
                      <span className="p-table-sub">{device.platform} · {device.publicKeyPreview}</span>
                    </td>
                    <td>
                      <span className="p-ip">{device.ipv4Address}</span>
                      <span className="p-table-sub" style={{ display: "block", marginTop: 2, fontFamily: "inherit" }}>{device.pool?.cidr ?? "No pool assigned"}</span>
                    </td>
                    <td>
                      <span className="p-table-strong">{device.node?.hostname ?? "Unassigned"}</span>
                      <span className="p-table-sub">{device.node ? `${device.node.countryCode}-${device.node.city} · ${device.node.publicIp}` : "Waiting for assignment"}</span>
                    </td>
                    <td>
                      <span className="p-table-strong">{formatDate(device.lastConfigIssuedAt)}</span>
                      <span className="p-table-sub">created {formatDate(device.createdAt)}</span>
                    </td>
                    <td><span className={`p-status ${device.status}`}>{device.status}</span></td>
                    <td>
                      <TableActions>
                        {device.status !== "revoked" ? (
                          <MutationActionButton
                            body={{ action: "revoke" }}
                            busyLabel="Revoking…"
                            confirmMessage="Revoke this device and remove it from active peer exports?"
                            endpoint={`/api/portal/devices/${device.id}`}
                            label="Revoke"
                          />
                        ) : null}
                      </TableActions>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}