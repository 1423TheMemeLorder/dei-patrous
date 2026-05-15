"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignInForm({
  role,
  next,
}: {
  role?: "admin" | "customer";
  next?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { session?: { role: string }; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Invalid credentials.");
        return;
      }
      const dest = next ?? (data.session?.role === "admin" ? "/dashboard" : "/portal");
      router.push(dest);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const isAdmin = !role || role === "admin";

  return (
    <>
      <h2 className="signin-box-title">{isAdmin ? "Operator sign-in" : "Customer portal"}</h2>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label" htmlFor="email">
            Email address
          </label>
          <input
            id="email"
            type="email"
            className="input w-full"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy}
          />
        </div>
        <div className="form-field" style={{ marginBottom: 20 }}>
          <label className="form-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input w-full"
            placeholder="••••••••"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            disabled={busy}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="signin-demo">
        <div style={{ marginBottom: 4, fontWeight: 500, color: "var(--text-2)" }}>
          Demo credentials
        </div>
        <div>
          Admin · <code>ops@dei-patrous.local</code> / <code>Admin!2026</code>
        </div>
        <div>
          Customer · <code>alice@acme.com</code> / <code>Client!2026</code>
        </div>
      </div>
    </>
  );
}
