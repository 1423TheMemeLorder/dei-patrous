"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function SignInForm({
  role: initialRole,
  next,
}: {
  role?: "admin" | "customer";
  next?: string;
}) {
  const router = useRouter();
  const [role, setRole] = useState<"admin" | "customer">(initialRole || "admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Sync state if initialRole prop changes
  useEffect(() => {
    if (initialRole) {
      setRole(initialRole);
    }
  }, [initialRole]);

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

  return (
    <div className="dp-signin-form-box">
      {/* Role Toggle Tabs */}
      <div className="dp-signin-tabs">
        <button
          type="button"
          className={`dp-signin-tab ${role === "admin" ? "active" : ""}`}
          onClick={() => {
            setRole("admin");
            setError("");
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="dp-tab-icon"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          Operations Gate
        </button>
        <button
          type="button"
          className={`dp-signin-tab ${role === "customer" ? "active" : ""}`}
          onClick={() => {
            setRole("customer");
            setError("");
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="dp-tab-icon"
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          Subscriber Portal
        </button>
      </div>

      <div className="dp-signin-right-hdr">
        <h2 className="dp-signin-right-title dp-text-glow-gradient">
          {role === "admin" ? "Console Authentication" : "Subscriber Portal"}
        </h2>
        <p className="dp-signin-right-sub">
          {role === "admin"
            ? "Manage exit node topography, active telemetry, automated billing, and network credentials."
            : "Download active configuration profiles, view transaction receipts, and register client devices."}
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

      <form onSubmit={handleSubmit} className="dp-signin-form-element">
        <div className="dp-form-field">
          <label className="dp-form-label" htmlFor="email">
            Security Identifier
          </label>
          <div className="dp-input-wrapper">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="dp-input-icon"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <input
              id="email"
              type="email"
              className="dp-form-input dp-has-icon"
              placeholder={
                role === "admin" ? "operator@dei-patrous.local" : "subscriber@domain.com"
              }
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={busy}
            />
          </div>
        </div>

        <div className="dp-form-field" style={{ marginBottom: 28 }}>
          <label className="dp-form-label" htmlFor="password">
            Cryptographic Passphrase
          </label>
          <div className="dp-input-wrapper">
            <svg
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
              type={showPassword ? "text" : "password"}
              className="dp-form-input dp-has-icon dp-has-suffix"
              placeholder="••••••••"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              disabled={busy}
            />
            <button
              type="button"
              className="dp-input-suffix-btn"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="dp-btn dp-btn-primary"
          disabled={busy}
          style={{ width: "100%", border: "none", padding: "14px" }}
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
              Authenticating...
            </span>
          ) : (
            "Authenticate Gateway"
          )}
        </button>
      </form>
    </div>
  );
}
