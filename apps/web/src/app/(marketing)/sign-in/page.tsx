import { redirect } from "next/navigation";

import { defaultRedirectForRole, getSession } from "../../_lib/auth";
import ResetPasswordForm from "./ResetPasswordForm";
import SignInForm from "./SignInForm";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; role?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next ?? "";
  const role = params.role === "admin" ? "admin" : "customer";
  const resetToken = params.reset ?? "";
  const session = await getSession();

  if (session && !resetToken) {
    redirect(nextPath || defaultRedirectForRole(session.role));
  }

  return (
    <div className="signin-root">
      <div className="signin-card">
        {/* Header */}
        <div className="signin-header">
          <div className="signin-logo">
            <div className="signin-logo-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5" />
                <line x1="12" y1="2" x2="12" y2="22" />
                <line x1="2" y1="8.5" x2="22" y2="8.5" />
                <line x1="2" y1="15.5" x2="22" y2="15.5" />
              </svg>
            </div>
            <span className="signin-logo-name">Dei Patrous</span>
          </div>

          <div className="signin-heading">
            <h1>{resetToken ? "Set a new password" : "Welcome back"}</h1>
            <p>
              {resetToken
                ? "Choose a new password for your account."
                : "Sign in to access the control plane or customer portal."}
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="signin-body">
          {resetToken ? (
            <ResetPasswordForm token={resetToken} />
          ) : (
            <SignInForm defaultRole={role} nextPath={nextPath} />
          )}
        </div>
      </div>
    </div>
  );
}
