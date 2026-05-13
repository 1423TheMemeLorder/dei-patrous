"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/auth/password-reset", {
        body: JSON.stringify({ password, token }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setError(payload.error ?? "Password reset failed.");
        return;
      }

      setSuccess(payload.message ?? "Password updated — redirecting…");
      window.setTimeout(() => {
        router.push("/sign-in");
        router.refresh();
      }, 1200);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "contents" }}>
      <div className="signin-field">
        <label htmlFor="password">New password</label>
        <input
          autoComplete="new-password"
          id="password"
          name="password"
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          required
          type="password"
          value={password}
        />
      </div>

      <div className="signin-field">
        <label htmlFor="confirm-password">Confirm password</label>
        <input
          autoComplete="new-password"
          id="confirm-password"
          name="confirm-password"
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Repeat your new password"
          required
          type="password"
          value={confirmPassword}
        />
      </div>

      {error ? <div className="signin-error">{error}</div> : null}
      {success ? <div className="signin-success">{success}</div> : null}

      <button className="signin-submit" disabled={busy} type="submit">
        {busy ? "Updating…" : "Set new password"}
      </button>
    </form>
  );
}
