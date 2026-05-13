"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { WebSession } from "../../_lib/auth";

export default function SignInForm({
  defaultEmail,
  defaultRole,
  nextPath,
}: {
  defaultEmail?: string;
  defaultRole: "admin" | "customer";
  nextPath: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/sign-in", {
        body: JSON.stringify({ email, password }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        session?: WebSession;
      };

      if (!response.ok || !payload.session) {
        setError(payload.error ?? "Sign-in failed.");
        return;
      }

      const destination =
        nextPath && nextPath !== "/sign-in"
          ? nextPath
          : payload.session.role === "admin"
            ? "/dashboard"
            : "/portal";

      router.push(destination);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-card">
      <h1>{defaultRole === "admin" ? "Operator access" : "Account access"}</h1>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            autoComplete="email"
            id="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder={defaultRole === "admin" ? "ops@dei-patrous.local" : "client@example.com"}
            type="email"
            value={email}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            autoComplete="current-password"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            type="password"
            value={password}
          />
        </div>
        {error ? <p className="note notice-error">{error}</p> : null}
        <button className="button primary" disabled={busy} type="submit">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="note">
        Demo credentials: {defaultRole === "admin" ? "ops@dei-patrous.local / Admin!2026" : "any seeded client email / Client!2026"}
      </p>
    </section>
  );
}