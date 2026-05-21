import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { defaultRedirectForRole, getSession } from "../../_lib/auth";
import { BRAND_NAME, BrandMark } from "../../components/Brand";
import ResetPasswordForm from "./ResetPasswordForm";
import SignInForm from "./SignInForm";
import "../landing.css";

export const metadata: Metadata = {
  title: "Sign In - Dei Patrous",
  description: "Sign in to download VPN profiles, manage devices, and view account access.",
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
    <div className="dp-signin-wrapper dp-auth-redesign">
      <div className="dp-grid-overlay" />
      <div className="dp-radial-glows">
        <div className="dp-glow-1" />
        <div className="dp-glow-2" />
      </div>

      <div className="dp-signin-container">
        <div className="dp-signin-left">
          <div className="dp-signin-left-logo">
            <span className="dp-logo-icon">
              <BrandMark size={20} />
            </span>
            <span>{BRAND_NAME.toUpperCase()}</span>
          </div>

          <h1 className="dp-signin-left-title dp-text-glow-gradient">
            Sign in to
            <br />
            connect securely.
          </h1>
        </div>

        <div className="dp-signin-right">
          {isReset ? (
            <ResetPasswordForm token={params.reset ?? ""} />
          ) : (
            <SignInForm {...(params.next ? { next: params.next } : {})} />
          )}
        </div>
      </div>
    </div>
  );
}
