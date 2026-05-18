"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/* ── Display name ─────────────────────────────────────────── */
export function ProfileNameForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setMsg({ type: "error", text: "Display name cannot be empty." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "error", text: payload.error ?? "Failed to update name." });
        return;
      }
      setMsg({ type: "success", text: "Display name updated." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      <div className="form-field">
        <label className="form-label" htmlFor="pf-name">
          Display name
        </label>
        <input
          id="pf-name"
          className="input w-full"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          placeholder="Your full name"
        />
      </div>
      <div className="pf-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? (
            <>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
                style={{ animation: "spin 0.8s linear infinite" }}
              >
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
              Saving…
            </>
          ) : (
            "Save name"
          )}
        </button>
      </div>
    </form>
  );
}

/* ── Change password ──────────────────────────────────────── */
export function ProfilePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!current) {
      setMsg({ type: "error", text: "Enter your current password." });
      return;
    }
    if (next.length < 8) {
      setMsg({ type: "error", text: "New password must be at least 8 characters." });
      return;
    }
    if (next !== confirm) {
      setMsg({ type: "error", text: "Passwords do not match." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "error", text: payload.error ?? "Failed to update password." });
        return;
      }
      setMsg({ type: "success", text: "Password updated successfully." });
      setCurrent("");
      setNext("");
      setConfirm("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      <div className="form-field">
        <label className="form-label" htmlFor="pf-cur">
          Current password
        </label>
        <input
          id="pf-cur"
          type="password"
          className="input w-full"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
          placeholder="Your current password"
        />
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="pf-new">
          New password
        </label>
        <input
          id="pf-new"
          type="password"
          className="input w-full"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          placeholder="At least 8 characters"
        />
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="pf-conf">
          Confirm new password
        </label>
        <input
          id="pf-conf"
          type="password"
          className="input w-full"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          placeholder="Repeat new password"
        />
      </div>
      <div className="pf-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? (
            <>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
                style={{ animation: "spin 0.8s linear infinite" }}
              >
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
              Updating…
            </>
          ) : (
            "Update password"
          )}
        </button>
      </div>
    </form>
  );
}
