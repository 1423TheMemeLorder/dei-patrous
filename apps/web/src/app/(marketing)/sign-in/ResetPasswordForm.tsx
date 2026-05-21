"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Reset failed. The link may have expired.");
        return;
      }
      setSuccess(true);
      setTimeout(() => router.push("/sign-in"), 2000);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <div style={{ textAlign: "center" }}>
        <h2
          className="dp-signin-right-title dp-text-glow-gradient"
          style={{ marginBottom: "16px" }}
        >
          Security Passphrase Updated
        </h2>
        <div
          style={{
            background: "rgba(52, 211, 153, 0.08)",
            border: "1px solid rgba(52, 211, 153, 0.2)",
            color: "var(--dp-accent-3)",
            padding: "16px",
            borderRadius: "8px",
            fontSize: "14px",
          }}
        >
          Your security passphrase has been changed successfully. Initializing routing session
          redirect...
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="dp-signin-right-hdr">
        <h2 className="dp-signin-right-title dp-text-glow-gradient">Set New Passphrase</h2>
        <p className="dp-signin-right-sub">
          Define a new cryptographically robust passcode to authenticate your VPN node control
          session.
        </p>
      </div>

      {error && (
        <div className="dp-alert-error">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="dp-form-field">
          <label className="dp-form-label" htmlFor="password">
            New Security Passphrase
          </label>
          <input
            id="password"
            type="password"
            className="dp-form-input"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            disabled={busy}
          />
        </div>
        <div className="dp-form-field" style={{ marginBottom: 24 }}>
          <label className="dp-form-label" htmlFor="confirm">
            Confirm Passphrase
          </label>
          <input
            id="confirm"
            type="password"
            className="dp-form-input"
            placeholder="Repeat passphrase"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            disabled={busy}
          />
        </div>
        <button
          type="submit"
          className="dp-btn dp-btn-primary"
          disabled={busy}
          style={{ width: "100%", border: "none", padding: "14px" }}
        >
          {busy ? "Updating Gateway Keys..." : "Update Gateway Keys"}
        </button>
      </form>
    </>
  );
}
