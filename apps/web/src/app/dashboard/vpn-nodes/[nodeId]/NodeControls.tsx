"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { MutationActionButton } from "../../components/TableActions";

type NodeControlData = {
  adminState: string;
  availableSlots: number;
  city: string;
  countryCode: string;
  countryName: string;
  hostname: string;
  id: string;
  listenPort: number;
  publicIp: string;
};

function PingIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M2 10a8 8 0 1116 0 8 8 0 01-16 0zm8-5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function NodeEditModal({
  node,
  onClose,
}: {
  node: NodeControlData;
  onClose: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    availableSlots: String(node.availableSlots),
    city: node.city,
    countryCode: node.countryCode,
    countryName: node.countryName,
    hostname: node.hostname,
    listenPort: String(node.listenPort),
    publicIp: node.publicIp,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/admin/nodes/${node.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          availableSlots: Number(form.availableSlots),
          city: form.city.trim(),
          countryCode: form.countryCode.trim().toUpperCase(),
          countryName: form.countryName.trim(),
          hostname: form.hostname.trim(),
          listenPort: Number(form.listenPort),
          publicIp: form.publicIp.trim(),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage({ type: "error", text: payload.error ?? "Node update failed." });
        return;
      }
      setMessage({ type: "success", text: "Node updated." });
      router.refresh();
      setTimeout(onClose, 700);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      open
      className="modal-overlay"
      aria-labelledby="node-edit-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !busy) onClose();
      }}
      tabIndex={-1}
    >
      <div className="modal" style={{ width: 620 }}>
        <div className="modal-hdr">
          <div className="modal-title" id="node-edit-title">
            Edit node endpoint
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
          >
            <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
        <form onSubmit={save}>
          <div className="modal-body">
            {message && (
              <div className={`alert alert-${message.type}`} style={{ marginBottom: 14 }}>
                {message.text}
              </div>
            )}
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-field">
                <label className="form-label" htmlFor="node-hostname">
                  Hostname
                </label>
                <input
                  id="node-hostname"
                  className="input w-full"
                  value={form.hostname}
                  onChange={(event) => setForm({ ...form, hostname: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="node-public-ip">
                  Public IP
                </label>
                <input
                  id="node-public-ip"
                  className="input w-full"
                  value={form.publicIp}
                  onChange={(event) => setForm({ ...form, publicIp: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="node-port">
                  WireGuard port
                </label>
                <input
                  id="node-port"
                  className="input w-full"
                  type="number"
                  min={1}
                  max={65535}
                  value={form.listenPort}
                  onChange={(event) => setForm({ ...form, listenPort: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="node-slots">
                  Open capacity
                </label>
                <input
                  id="node-slots"
                  className="input w-full"
                  type="number"
                  min={0}
                  value={form.availableSlots}
                  onChange={(event) => setForm({ ...form, availableSlots: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="node-city">
                  City
                </label>
                <input
                  id="node-city"
                  className="input w-full"
                  value={form.city}
                  onChange={(event) => setForm({ ...form, city: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="node-country">
                  Country
                </label>
                <input
                  id="node-country"
                  className="input w-full"
                  value={form.countryName}
                  onChange={(event) => setForm({ ...form, countryName: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="node-country-code">
                  Country code
                </label>
                <input
                  id="node-country-code"
                  className="input w-full"
                  maxLength={2}
                  value={form.countryCode}
                  onChange={(event) => setForm({ ...form, countryCode: event.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="modal-ftr">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving..." : "Save node"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

export function NodeControls({ node }: { node: NodeControlData }) {
  const [showEdit, setShowEdit] = useState(false);
  const [pingState, setPingState] = useState<
    | { type: "idle" }
    | { type: "busy" }
    | { type: "ok"; latencyMs: number | null }
    | { type: "fail" }
  >({ type: "idle" });

  async function pingNode() {
    setPingState({ type: "busy" });
    try {
      const response = await fetch(`/api/admin/nodes/${node.id}/ping`, { method: "POST" });
      const payload = (await response.json()) as { online?: boolean; latencyMs?: number | null };
      setPingState(
        response.ok && payload.online
          ? { type: "ok", latencyMs: payload.latencyMs ?? null }
          : { type: "fail" },
      );
    } catch {
      setPingState({ type: "fail" });
    }
  }

  return (
    <>
      <div className="node-action-stack">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={pingNode}
          disabled={pingState.type === "busy"}
        >
          <PingIcon />
          {pingState.type === "busy" ? "Pinging..." : "Ping node"}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setShowEdit(true)}
        >
          Edit endpoint
        </button>
        {node.adminState === "active" && (
          <MutationActionButton
            action="maintenance"
            url={`/api/admin/nodes/${node.id}`}
            label="Maintenance"
            variant="ghost"
            confirm={`Put ${node.city} into maintenance mode? It will stop accepting new connections.`}
          />
        )}
        {node.adminState === "maintenance" && (
          <MutationActionButton
            action="activate"
            url={`/api/admin/nodes/${node.id}`}
            label="Activate"
            variant="success"
            confirm={`Activate ${node.city}? It will resume accepting connections.`}
          />
        )}
        {node.adminState !== "disabled" && node.adminState !== "draining" && (
          <MutationActionButton
            action="drain"
            url={`/api/admin/nodes/${node.id}`}
            label="Drain"
            variant="danger"
            confirm={`Drain ${node.city}?`}
          />
        )}
      </div>
      {pingState.type === "ok" && (
        <div className="alert alert-success node-ping-result">
          Node responded{pingState.latencyMs !== null ? ` in ${pingState.latencyMs}ms` : ""}.
        </div>
      )}
      {pingState.type === "fail" && (
        <div className="alert alert-danger node-ping-result">
          No ping response from {node.publicIp}.
        </div>
      )}
      {showEdit && <NodeEditModal node={node} onClose={() => setShowEdit(false)} />}
    </>
  );
}
