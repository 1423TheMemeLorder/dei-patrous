import { redirect } from "next/navigation";
import { defaultRedirectForRole, getSession } from "../../_lib/auth";
import ResetPasswordForm from "./ResetPasswordForm";
import SignInForm from "./SignInForm";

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
    <div className="signin-page">
      <div className="signin-card">
        {/* Brand */}
        <div className="signin-brand">
          <div className="signin-logo">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              role="img"
              aria-label="dei-patrous shield logo"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <div className="signin-app-name">dei-patrous</div>
          <div className="signin-tagline">VPN Control Plane</div>
        </div>

        {/* Form card */}
        <div className="signin-box">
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
