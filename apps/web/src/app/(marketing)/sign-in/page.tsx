import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { defaultRedirectForRole, getSession } from "../../_lib/auth";
import { BRAND_NAME, BrandMark } from "../../components/Brand";
import ResetPasswordForm from "./ResetPasswordForm";
import SignInForm from "./SignInForm";
import "../landing.css";

export const metadata: Metadata = {
  title: "Sign In - Dei Patrous",
  description:
    "Secure gateway control plane administration and client self-service configuration portal.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; next?: string; role?: string }>;
}) {
  const session = await getSession();
  const params = await searchParams;

  if (session) {
    redirect(params.next ?? defaultRedirectForRole(session.role));
  }

  const isReset = Boolean(params.reset);

  return (
    <div className="dp-signin-wrapper">
      {/* Background patterns */}
      <div className="dp-grid-overlay" />
      <div className="dp-radial-glows">
        <div className="dp-glow-1" />
        <div className="dp-glow-2" />
      </div>

      <div className="dp-signin-container">
        {/* Left Side: Brand Panel */}
        <div className="dp-signin-left">
          <div className="dp-signin-left-logo">
            <span className="dp-logo-icon">
              <BrandMark size={20} />
            </span>
            <span>DEI PATROUS</span>
          </div>

          <h1 className="dp-signin-left-title dp-text-glow-gradient">
            Sovereign Gateway
            <br />
            Control Plane
          </h1>

          <p className="dp-signin-left-desc">
            Reclaim cryptographic authority. Authenticate directly into your private, self-hosted
            VPN network controller dashboard.
          </p>

          {/* Simulated Cryptographic Connection Monitor */}
          <div className="dp-signin-left-bullets" style={{ marginTop: "20px" }}>
            <div className="dp-signin-bullet">
              <span className="dp-signin-bullet-icon">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <span>Encrypted WireGuard Tunnels</span>
            </div>

            <div className="dp-signin-bullet">
              <span className="dp-signin-bullet-icon">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
              </span>
              <span>Decentralized Exit-Node Fleet</span>
            </div>

            <div className="dp-signin-bullet">
              <span className="dp-signin-bullet-icon">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </span>
              <span>Automated Bitcoin billing</span>
            </div>
          </div>
        </div>

        {/* Right Side: Form Panel */}
        <div className="dp-signin-right">
          {isReset ? (
            <ResetPasswordForm token={params.reset ?? ""} />
          ) : (
            <SignInForm
              {...(params.role === "admin" || params.role === "customer"
                ? { role: params.role }
                : {})}
              {...(params.next ? { next: params.next } : {})}
            />
          )}
        </div>
      </div>
    </div>
  );
}
