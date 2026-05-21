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
      <div style={{ width: "100%", maxWidth: "340px", textAlign: "center" }}>
        <h2
          className="dp-signin-right-title dp-text-glow-gradient"
          style={{ marginBottom: "16px" }}
        >
          Password updated
        </h2>
        <div
          style={{
            background: "rgba(52, 211, 153, 0.08)",
            border: "1px solid rgba(52, 211, 153, 0.2)",
            color: "var(--dp-accent-emerald)",
            padding: "16px",
            borderRadius: "8px",
            fontSize: "14px",
            lineHeight: "1.5",
          }}
        >
          Your password has been reset successfully. Redirecting to sign in...
        </div>
      </div>
    );
  }

  return (
    <div className="dp-signin-form-box">
      <div className="dp-signin-right-hdr">
        <h2 className="dp-signin-right-title dp-text-glow-gradient">New password</h2>
        <p className="dp-signin-right-sub">
          Choose a password with at least 8 characters to regain access.
        </p>
      </div>

      {error && (
        <div className="dp-alert-error">
          <svg
            aria-hidden="true"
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

      <form onSubmit={handleSubmit} className="dp-signin-form-element">
        <div className="dp-form-field">
          <label className="dp-form-label" htmlFor="password">
            New password
          </label>
          <div className="dp-input-wrapper">
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="dp-input-icon"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <input
              id="password"
              type="password"
              className="dp-form-input dp-has-icon"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              disabled={busy}
            />
          </div>
        </div>
        <div className="dp-form-field">
          <label className="dp-form-label" htmlFor="confirm">
            Confirm password
          </label>
          <div className="dp-input-wrapper">
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="dp-input-icon"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <input
              id="confirm"
              type="password"
              className="dp-form-input dp-has-icon"
              placeholder="Repeat password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              disabled={busy}
            />
          </div>
        </div>
        <button
          type="submit"
          className="dp-btn dp-btn-primary"
          disabled={busy}
          style={{ width: "100%", marginTop: "8px" }}
        >
          {busy ? (
            <span className="dp-btn-spinner-wrapper">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className="dp-spinner"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              Resetting...
            </span>
          ) : (
            "Save new password"
          )}
        </button>
      </form>
    </div>
  );
}
