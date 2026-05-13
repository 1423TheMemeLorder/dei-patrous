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
    <main className="sign-in-shell">
      <section className="page-header panel">
        <span className="eyebrow">Customer access</span>
        <h1>{resetToken ? "Set a new password" : "Sign in"}</h1>
        <p>
          {resetToken
            ? "This link lets a customer set a fresh password after an operator-triggered reset email."
            : "Sign in now issues a real session and routes customers into the device portal while keeping operator access behind a separate admin role."}
        </p>
      </section>

      {resetToken ? <ResetPasswordForm token={resetToken} /> : <SignInForm defaultRole={role} nextPath={nextPath} />}
    </main>
  );
}
