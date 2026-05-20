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
      <div className="signin-form-hdr">
        <h2 className="signin-form-title">
          {isAdmin ? "Operations sign in" : "Customer VPN portal"}
        </h2>
        <p className="signin-form-sub">
          {isAdmin
            ? "Manage nodes, customers, billing, and VPN health"
            : "Download configs and manage your devices"}
        </p>
      </div>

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
        <div className="form-field" style={{ marginBottom: 24 }}>
          <label className="form-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input w-full"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            disabled={busy}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={busy}>
          {busy ? (
            <>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ animation: "spin 0.8s linear infinite" }}>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <div className="signin-demo">
        <div className="signin-demo-title">Demo credentials</div>
        <div className="signin-demo-row">
          <span className="signin-demo-role">Admin</span>
          <code>ops@dei-patrous.local</code>
          <span className="signin-demo-sep">/</span>
          <code>Admin!2026</code>
        </div>
        <div className="signin-demo-row">
          <span className="signin-demo-role">Customer</span>
          <code>alice@acme.com</code>
          <span className="signin-demo-sep">/</span>
          <code>Client!2026</code>
        </div>
      </div>
    </>
  );
}
