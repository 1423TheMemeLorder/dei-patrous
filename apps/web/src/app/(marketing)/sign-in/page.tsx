import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { defaultRedirectForRole, getSession } from "../../_lib/auth";
import { BrandMark, BRAND_NAME, BRAND_TAGLINE } from "../../components/Brand";
import ResetPasswordForm from "./ResetPasswordForm";
import SignInForm from "./SignInForm";

export const metadata: Metadata = {
  title: "Access Console",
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
    <div className="signin-page">
      <div className="signin-card">
        {/* Brand */}
        <div className="signin-brand">
          <div className="signin-logo">
            <BrandMark size={28} label={`${BRAND_NAME} logo`} />
          </div>
          <div className="signin-app-name">{BRAND_NAME}</div>
          <div className="signin-tagline">{BRAND_TAGLINE}</div>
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
