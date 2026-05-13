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
    <main className="dashboard-shell">
      <section className="page-header panel portal-hero">
        <span className="eyebrow">Customer portal</span>
        <h1>{client.name}</h1>
        <p>
          Manage active VPN devices, download fresh WireGuard configs, and verify that your service access is still live.
        </p>
        <div className="portal-meta">
          <span className="status">{client.status}</span>
          <span className="status">{client.plan} plan</span>
          <span className="status">{client.region}</span>
        </div>
      </section>

      <section className="section-grid portal-grid">
        <article className="card portal-section">
          <div className="section-header">
            <div>
              <h2>Service state</h2>
              <p>{client.email}</p>
            </div>
          </div>
          <div className="inline-fields portal-inline">
            <div className="metric">
              <h2>Access</h2>
              <strong>{client.status}</strong>
              <p>Suspended accounts can sign in but cannot issue fresh VPN configs.</p>
            </div>
            <div className="metric">
              <h2>Renews through</h2>
              <strong>{client.accessEndsAt ? new Date(client.accessEndsAt).toLocaleDateString("en-GB") : "No expiry"}</strong>
              <p>Current entitlement window for config issuance and peer export.</p>
            </div>
            <div className="metric">
              <h2>Provisioned devices</h2>
              <strong>{devices.filter((device) => device.status !== "revoked").length}/{deviceLimit}</strong>
              <p>Revoke old devices before you rotate or reissue if you hit your plan cap.</p>
            </div>
          </div>
        </article>

        <article className="card portal-section">
          <div className="section-header">
            <div>
              <h2>Issue new device</h2>
              <p>Each download includes the private key once. Revoke and recreate to rotate.</p>
            </div>
          </div>
          <div className="portal-device-form">
            <div className="field">
              <label htmlFor="device-name">Device name</label>
              <input id="device-name" onChange={(event) => setName(event.target.value)} value={name} />
            </div>
            <div className="field">
              <label htmlFor="device-platform">Platform</label>
              <select
                className="tbl-select"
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
            {error ? <p className="note notice-error">{error}</p> : null}
            <button className="button primary" disabled={busy} onClick={issueDevice} type="button">
              {busy ? "Issuing…" : "Issue and download config"}
            </button>
          </div>
        </article>
      </section>

      <section className="card portal-section">
        <div className="section-header">
          <div>
            <h2>Device inventory</h2>
            <p>Revoked devices disappear from node peer exports and can no longer be used.</p>
          </div>
        </div>
        {devices.length === 0 ? (
          <p className="note">No VPN configs have been issued yet.</p>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table portal-table">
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
                      <strong>{device.name}</strong>
                      <p className="note">{device.platform} · {device.publicKeyPreview}</p>
                    </td>
                    <td>
                      <strong>{device.ipv4Address}</strong>
                      <p className="note">{device.pool?.cidr ?? "No pool assigned"}</p>
                    </td>
                    <td>
                      <strong>{device.node?.hostname ?? "Unassigned"}</strong>
                      <p className="note">{device.node ? `${device.node.countryCode}-${device.node.city} · ${device.node.publicIp}` : "Waiting for assignment"}</p>
                    </td>
                    <td>
                      <strong>{formatDate(device.lastConfigIssuedAt)}</strong>
                      <p className="note">created {formatDate(device.createdAt)}</p>
                    </td>
                    <td><span className="status">{device.status}</span></td>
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
      </section>
    </main>
  );
}