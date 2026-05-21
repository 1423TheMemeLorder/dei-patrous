"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Tab = "identity" | "security" | "sessions";

const SpinIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
    style={{ animation: "spin 0.8s linear infinite" }}
  >
    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
  </svg>
);

/* ── Identity tab ─────────────────────────────────────────── */
function IdentityForm({
  initialEmail,
  initialName,
}: { initialEmail: string; initialName: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName) {
      setMsg({ type: "error", text: "Display name cannot be empty." });
      return;
    }
    if (!trimmedEmail.includes("@")) {
      setMsg({ type: "error", text: "Enter a valid login email." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, name: trimmedName }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "error", text: payload.error ?? "Failed to update name." });
        return;
      }
      setMsg({ type: "success", text: "Profile updated." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="pf2-form">
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      <div className="pf2-field-group">
        <label className="pf2-field-label" htmlFor="pf-name">
          Display name
        </label>
        <p className="pf2-field-hint">Shown in the navigation bar and across the platform.</p>
        <input
          id="pf-name"
          className="input pf2-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          placeholder="e.g. Alex Mercer"
        />
      </div>
      <div className="pf2-field-group">
        <label className="pf2-field-label" htmlFor="pf-email">
          Login email
        </label>
        <p className="pf2-field-hint">Used for admin sign-in and audit attribution.</p>
        <input
          id="pf-email"
          className="input pf2-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          placeholder="admin@example.com"
        />
      </div>
      <div className="pf2-form-footer">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? (
            <>
              <SpinIcon /> Saving…
            </>
          ) : (
            "Save changes"
          )}
        </button>
      </div>
    </form>
  );
}

function SessionsForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function revokeOtherSessions() {
    if (!window.confirm("Sign out your other active sessions?")) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account/sessions", { method: "POST" });
      const payload = (await res.json()) as { revoked?: number; error?: string };
      if (!res.ok) {
        setMsg({ type: "error", text: payload.error ?? "Could not revoke sessions." });
        return;
      }
      setMsg({ type: "success", text: `Signed out ${payload.revoked ?? 0} other session(s).` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pf2-form">
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      <div className="stg2-danger-action">
        <div className="stg2-danger-action-body">
          <div className="stg2-danger-action-title">Other sessions</div>
          <div className="stg2-danger-action-sub">
            Keep this browser signed in and revoke every other session for your admin account.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={revokeOtherSessions}
        >
          {busy ? "Signing out..." : "Sign out other sessions"}
        </button>
      </div>
    </div>
  );
}

/* ── Security tab ─────────────────────────────────────────── */
function SecurityForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const strength = next.length === 0 ? 0 : next.length < 8 ? 1 : next.length < 12 ? 2 : 3;
  const strengthLabel = ["", "Weak", "Fair", "Strong"][strength];
  const strengthClass = ["", "pf2-str--weak", "pf2-str--fair", "pf2-str--strong"][strength];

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
    <form onSubmit={handleSubmit} className="pf2-form">
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      <div className="pf2-field-group">
        <label className="pf2-field-label" htmlFor="pf-cur">
          Current password
        </label>
        <input
          id="pf-cur"
          type="password"
          className="input pf2-input"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
          placeholder="Your current password"
        />
      </div>
      <div className="pf2-field-group">
        <label className="pf2-field-label" htmlFor="pf-new">
          New password
        </label>
        <input
          id="pf-new"
          type="password"
          className="input pf2-input"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
        />
        {next.length > 0 && (
          <div className="pf2-strength">
            <div className="pf2-strength-bars">
              {[1, 2, 3].map((n) => (
                <div key={n} className={`pf2-strength-bar ${strength >= n ? strengthClass : ""}`} />
              ))}
            </div>
            <span className={`pf2-strength-label ${strengthClass}`}>{strengthLabel}</span>
          </div>
        )}
      </div>
      <div className="pf2-field-group">
        <label className="pf2-field-label" htmlFor="pf-conf">
          Confirm new password
        </label>
        <input
          id="pf-conf"
          type="password"
          className="input pf2-input"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          placeholder="Repeat new password"
        />
        {confirm.length > 0 && next !== confirm && (
          <p className="pf2-field-error">Passwords do not match</p>
        )}
      </div>
      <div className="pf2-form-footer">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? (
            <>
              <SpinIcon /> Updating…
            </>
          ) : (
            "Update password"
          )}
        </button>
      </div>
    </form>
  );
}

/* ── Exported tabbed shell ────────────────────────────────── */
export function ProfileTabs({
  initialEmail,
  initialName,
}: { initialEmail: string; initialName: string }) {
  const [tab, setTab] = useState<Tab>("identity");

  return (
    <div className="pf2-card">
      <div className="pf2-tab-bar">
        <button
          type="button"
          className={`pf2-tab-btn${tab === "identity" ? " pf2-tab-btn--active" : ""}`}
          onClick={() => setTab("identity")}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          Identity
        </button>
        <button
          type="button"
          className={`pf2-tab-btn${tab === "security" ? " pf2-tab-btn--active" : ""}`}
          onClick={() => setTab("security")}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          Security
        </button>
        <button
          type="button"
          className={`pf2-tab-btn${tab === "sessions" ? " pf2-tab-btn--active" : ""}`}
          onClick={() => setTab("sessions")}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
          Sessions
        </button>
        <div className="pf2-tab-spacer" />
        <span className="pf2-tab-hint">
          {tab === "identity"
            ? "Update your admin identity"
            : tab === "security"
              ? "Change your login password"
              : "Control active sign-ins"}
        </span>
      </div>

      <div className="pf2-tab-body">
        {tab === "identity" ? (
          <IdentityForm initialEmail={initialEmail} initialName={initialName} />
        ) : tab === "security" ? (
          <SecurityForm />
        ) : (
          <SessionsForm />
        )}
      </div>
    </div>
  );
}
