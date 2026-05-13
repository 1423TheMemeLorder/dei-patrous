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

    if (busy) {
      return;
    }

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
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };

      if (!response.ok) {
        setError(payload.error ?? "Password reset failed.");
        return;
      }

      setSuccess(payload.message ?? "Password updated. Redirecting to sign-in…");
      window.setTimeout(() => {
        router.push("/sign-in");
        router.refresh();
      }, 1200);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-card">
      <h1>Reset password</h1>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="password">New password</label>
          <input
            autoComplete="new-password"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="New password"
            type="password"
            value={password}
          />
        </div>
        <div className="field">
          <label htmlFor="confirm-password">Confirm password</label>
          <input
            autoComplete="new-password"
            id="confirm-password"
            name="confirm-password"
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Confirm password"
            type="password"
            value={confirmPassword}
          />
        </div>
        {error ? <p className="note notice-error">{error}</p> : null}
        {success ? <p className="note notice-success">{success}</p> : null}
        <button className="button primary" disabled={busy} type="submit">
          {busy ? "Updating…" : "Update password"}
        </button>
      </form>
    </section>
  );
}