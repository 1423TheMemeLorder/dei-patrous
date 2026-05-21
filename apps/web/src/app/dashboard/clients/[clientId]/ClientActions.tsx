"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { ConfirmModal } from "../../../components/ConfirmModal";
import { ReactivationActionButton } from "../ReactivationAction";

// ─── Types ────────────────────────────────────────────────────────────────────

type ClientData = {
  id: string;
  name: string;
  email: string;
  region: string;
  plan: string;
  status: string;
  lastPasswordResetAt: string | null;
};

type ActionState =
  | { type: "idle" }
  | { type: "busy"; label: string }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

// ─── Helpers ─────────────────────────────────────────────────────────────────

const REGIONS = [
  "amsterdam",
  "athens",
  "berlin",
  "brussels",
  "budapest",
  "chicago",
  "copenhagen",
  "dallas",
  "dubai",
  "frankfurt",
  "helsinki",
  "hong kong",
  "lisbon",
  "london",
  "los angeles",
  "madrid",
  "miami",
  "milan",
  "montreal",
  "moscow",
  "mumbai",
  "new york",
  "oslo",
  "paris",
  "prague",
  "rome",
  "seattle",
  "singapore",
  "seoul",
  "stockholm",
  "sydney",
  "taipei",
  "tokyo",
  "toronto",
  "vienna",
  "warsaw",
  "zurich",
];

function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

function EditModal({
  client,
  onClose,
  onSaved,
}: {
  client: ClientData;
  onClose: () => void;
  onSaved: (next: Partial<ClientData>) => void;
}) {
  const [name, setName] = useState(client.name);
  const [email, setEmail] = useState(client.email);
  const [region, setRegion] = useState(client.region);
  const [state, setState] = useState<ActionState>({ type: "idle" });
  const nameRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) nameRef.current?.focus();
  }, [mounted]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState({ type: "busy", label: "Saving…" });

    try {
      const res = await fetch(`/api/admin/clients/${client.id}`, {
        body: JSON.stringify({ name: name.trim(), email: email.trim(), region: region.trim() }),
        headers: { "content-type": "application/json" },
        method: "PATCH",
      });
      const body = (await res.json()) as { message?: string; error?: string };

      if (!res.ok) {
        setState({ type: "error", message: body.error ?? "Update failed." });
        return;
      }

      setState({ type: "success", message: body.message ?? "Profile updated." });
      onSaved({ name: name.trim(), email: email.trim(), region: region.trim() });
      setTimeout(onClose, 900);
    } catch {
      setState({ type: "error", message: "Network error. Please try again." });
    }
  }

  if (!mounted) return null;

  const busy = state.type === "busy";

  return createPortal(
    <dialog
      open
      className="modal-overlay"
      aria-labelledby="edit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      tabIndex={-1}
    >
      <div className="modal" style={{ width: 520 }}>
        <div className="modal-hdr">
          <div className="modal-title" id="edit-modal-title">
            Edit client profile
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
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

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {state.type === "error" && (
              <div className="alert alert-danger" style={{ marginBottom: 16 }}>
                {state.message}
              </div>
            )}
            {state.type === "success" && (
              <div className="alert alert-success" style={{ marginBottom: 16 }}>
                {state.message}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="edit-name" className="form-label">
                Full name
              </label>
              <input
                ref={nameRef}
                id="edit-name"
                type="text"
                className="input"
                style={{ width: "100%" }}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={busy}
                required
                minLength={2}
                maxLength={120}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-email" className="form-label">
                Email address
              </label>
              <input
                id="edit-email"
                type="email"
                className="input"
                style={{ width: "100%" }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                required
              />
              <div className="form-hint">
                Changing email migrates all activity and billing records.
              </div>
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label htmlFor="edit-region" className="form-label">
                Region
              </label>
              <select
                id="edit-region"
                className="select"
                style={{ width: "100%" }}
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                disabled={busy}
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {titleCase(r)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-ftr">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </dialog>,
    document.body,
  );
}

// ─── Reset Password Confirmation Modal ───────────────────────────────────────

function ResetPasswordModal({
  client,
  onSent,
  onClose,
}: {
  client: ClientData;
  onSent: (resetAvailableAt: string) => void;
  onClose: () => void;
}) {
  const [state, setState] = useState<ActionState>({ type: "idle" });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resetAvailableAt, setResetAvailableAt] = useState<string | null>(
    client.lastPasswordResetAt
      ? new Date(new Date(client.lastPasswordResetAt).getTime() + 60_000).toISOString()
      : null,
  );
  const [now, setNow] = useState(Date.now());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && state.type !== "busy") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, state.type]);

  async function handleSend() {
    setState({ type: "busy", label: "Sending…" });
    try {
      const res = await fetch(`/api/admin/clients/${client.id}/actions`, {
        body: JSON.stringify({ action: "send-reset-email" }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const body = (await res.json()) as {
        message?: string;
        previewUrl?: string;
        resetAvailableAt?: string;
        error?: string;
      };

      if (!res.ok) {
        setState({ type: "error", message: body.error ?? "Request failed." });
        if (body.resetAvailableAt) setResetAvailableAt(body.resetAvailableAt);
        return;
      }

      setState({ type: "success", message: body.message ?? "Reset email queued." });
      setPreviewUrl(body.previewUrl ?? null);
      if (body.resetAvailableAt) {
        setResetAvailableAt(body.resetAvailableAt);
        onSent(body.resetAvailableAt);
      }
    } catch {
      setState({ type: "error", message: "Network error. Please try again." });
    }
  }

  if (!mounted) return null;

  const busy = state.type === "busy";
  const done = state.type === "success";
  const remainingSeconds = resetAvailableAt
    ? Math.max(0, Math.ceil((new Date(resetAvailableAt).getTime() - now) / 1000))
    : 0;
  const blocked = remainingSeconds > 0 && !done;

  return createPortal(
    <dialog
      open
      className="modal-overlay"
      aria-labelledby="reset-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !busy) onClose();
      }}
      tabIndex={-1}
    >
      <div className="modal">
        <div className="modal-hdr">
          <div className="modal-title" id="reset-modal-title">
            Send password reset
          </div>
          {!busy && (
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          )}
        </div>

        <div className="modal-body">
          {!done ? (
            <>
              {state.type === "error" && (
                <div className="alert alert-danger" style={{ marginBottom: 16 }}>
                  {state.message}
                </div>
              )}
              {blocked && (
                <div className="alert alert-info" style={{ marginBottom: 16 }}>
                  You can send another reset email in {remainingSeconds}s.
                </div>
              )}
              <p style={{ color: "var(--text-2)", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                This will generate a 24-hour password reset link for{" "}
                <strong style={{ color: "var(--text-1)" }}>{client.email}</strong>. If the account
                does not exist yet it will be created automatically.
              </p>
            </>
          ) : (
            <>
              <div className="alert alert-success" style={{ marginBottom: previewUrl ? 16 : 0 }}>
                {(state as { type: "success"; message: string }).message}
              </div>
              {previewUrl && (
                <div>
                  <div className="form-label" style={{ marginBottom: 6 }}>
                    Reset link (dev preview)
                  </div>
                  <div className="ca-copy-row">
                    <code className="ca-code">{previewUrl}</code>
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Open
                    </a>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-ftr">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            {done ? "Close" : "Cancel"}
          </button>
          {!done && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSend}
              disabled={busy || blocked}
            >
              {busy ? "Sending…" : blocked ? `Send in ${remainingSeconds}s` : "Send reset email"}
            </button>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

// ─── Status Action Button ─────────────────────────────────────────────────────

function StatusActionButton({
  client,
  onDone,
}: {
  client: ClientData;
  onDone: (nextStatus: string) => void;
}) {
  const [state, setState] = useState<ActionState>({ type: "idle" });
  const [confirmOpen, setConfirmOpen] = useState(false);

  const isSuspended = client.status === "suspended";
  const label = isSuspended ? "Reactivate" : "Suspend";
  const btnClass = isSuspended ? "btn btn-success btn-sm" : "btn btn-danger btn-sm";

  if (isSuspended) {
    return (
      <ReactivationActionButton
        clientId={client.id}
        clientName={client.name}
        url={`/api/admin/clients/${client.id}/actions`}
        className={btnClass}
        label={label}
        onDone={(nextStatus) => onDone(nextStatus)}
      />
    );
  }

  async function handleClick() {
    setState({ type: "busy", label: `${label}…` });
    try {
      const res = await fetch(`/api/admin/clients/${client.id}/actions`, {
        body: JSON.stringify({ action: "suspend" }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const body = (await res.json()) as { error?: string };

      if (!res.ok) {
        setState({ type: "error", message: body.error ?? "Action failed." });
        return;
      }

      setState({ type: "idle" });
      onDone("suspended");
    } catch {
      setState({ type: "error", message: "Network error." });
    }
  }

  if (state.type === "error") {
    return <span style={{ color: "var(--red)", fontSize: 12 }}>{state.message}</span>;
  }

  return (
    <>
      <ConfirmModal
        open={confirmOpen}
        title={`Suspend client ${client.name}?`}
        message={`${client.name} will lose VPN service until an operator reactivates the account.`}
        confirmLabel="Suspend"
        variant="danger"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void handleClick();
        }}
      />
      <button
        type="button"
        className={btnClass}
        onClick={() => setConfirmOpen(true)}
        disabled={state.type === "busy"}
      >
        {state.type === "busy" ? (state as { type: "busy"; label: string }).label : label}
      </button>
    </>
  );
}

// ─── Main exported component ──────────────────────────────────────────────────

export function ClientActions({ initialClient }: { initialClient: ClientData }) {
  const [client, setClient] = useState(initialClient);
  const [showEdit, setShowEdit] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const router = useRouter();

  function handleSaved(next: Partial<ClientData>) {
    setClient((prev) => ({ ...prev, ...next }));
    router.refresh();
  }

  function handleStatusChange(nextStatus: string) {
    setClient((prev) => ({ ...prev, status: nextStatus }));
    router.refresh();
  }

  function handleResetSent(resetAvailableAt: string) {
    setClient((prev) => ({
      ...prev,
      lastPasswordResetAt: new Date(new Date(resetAvailableAt).getTime() - 60_000).toISOString(),
    }));
  }

  return (
    <>
      <div className="client-action-bar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setShowEdit(true)}
        >
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
          </svg>
          Edit profile
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setShowReset(true)}
        >
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
              clipRule="evenodd"
            />
          </svg>
          Reset password
        </button>

        <StatusActionButton client={client} onDone={handleStatusChange} />

        <Link
          href={`/dashboard/clients/${client.id}/activity`}
          className="btn btn-secondary btn-sm"
        >
          Activity log
        </Link>

        <Link href={`/dashboard/clients/${client.id}/billing`} className="btn btn-secondary btn-sm">
          Billing
        </Link>
      </div>

      {showEdit && (
        <EditModal client={client} onClose={() => setShowEdit(false)} onSaved={handleSaved} />
      )}

      {showReset && (
        <ResetPasswordModal
          client={client}
          onSent={handleResetSent}
          onClose={() => setShowReset(false)}
        />
      )}
    </>
  );
}
