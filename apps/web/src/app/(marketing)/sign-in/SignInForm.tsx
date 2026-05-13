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
  const [role, setRole] = useState<"admin" | "customer">(defaultRole);
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/sign-in", {
        body: JSON.stringify({ email, password }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        session?: WebSession;
      };

      if (!response.ok || !payload.session) {
        setError(payload.error ?? "Sign-in failed. Check your credentials.");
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
    <>
      {/* Role tabs */}
      <div className="signin-tabs">
        <button
          className={`signin-tab${role === "customer" ? " active" : ""}`}
          type="button"
          onClick={() => {
            setRole("customer");
            setEmail("");
            setError(null);
          }}
        >
          Customer
        </button>
        <button
          className={`signin-tab${role === "admin" ? " active" : ""}`}
          type="button"
          onClick={() => {
            setRole("admin");
            setEmail("");
            setError(null);
          }}
        >
          Operator
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "contents" }}>
        <div className="signin-field">
          <label htmlFor="email">Email address</label>
          <input
            autoComplete="email"
            id="email"
            name="email"
            onChange={(e) => setEmail(e.target.value)}
            placeholder={role === "admin" ? "ops@dei-patrous.local" : "client@example.com"}
            required
            type="email"
            value={email}
          />
        </div>

        <div className="signin-field">
          <label htmlFor="password">Password</label>
          <input
            autoComplete="current-password"
            id="password"
            name="password"
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
            type="password"
            value={password}
          />
        </div>

        {error ? <div className="signin-error">{error}</div> : null}

        <button className="signin-submit" disabled={busy} type="submit">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="signin-divider" />

      <p className="signin-hint">
        Demo —{" "}
        <strong>
          {role === "admin"
            ? "ops@dei-patrous.local / Admin!2026"
            : "any client email / Client!2026"}
        </strong>
      </p>
    </>
  );
}
