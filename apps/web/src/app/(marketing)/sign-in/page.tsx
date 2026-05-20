import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { defaultRedirectForRole, getSession } from "../../_lib/auth";
import { BrandMark, BRAND_NAME, BRAND_TAGLINE } from "../../components/Brand";
import ResetPasswordForm from "./ResetPasswordForm";
import SignInForm from "./SignInForm";

export const metadata: Metadata = {
  title: "Sign In",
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
    <div className="signin-shell">
      {/* ── Left brand panel ── */}
      <div className="signin-panel-left">
        <div className="signin-brand-block">
          <div className="signin-brand-icon">
            <BrandMark size={38} label={`${BRAND_NAME} logo`} />
          </div>
          <h1 className="signin-brand-name">{BRAND_NAME}</h1>
          <p className="signin-brand-tagline">{BRAND_TAGLINE}</p>

          <div className="signin-brand-pills" aria-label="VPN platform capabilities">
            <span className="signin-pill">
              <svg width="11" height="11" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              WireGuard tunnels
            </span>
            <span className="signin-pill">
              <svg width="11" height="11" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm14 1a1 1 0 11-2 0 1 1 0 012 0zM2 13a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2zm14 1a1 1 0 11-2 0 1 1 0 012 0z" clipRule="evenodd" />
              </svg>
              Exit-node fleet
            </span>
            <span className="signin-pill">
              <svg width="11" height="11" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
              </svg>
              Subscriber control
            </span>
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="signin-panel-right">
        <div className="signin-form-wrap">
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
