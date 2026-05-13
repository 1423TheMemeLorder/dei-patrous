import { redirect } from "next/navigation";

import { defaultRedirectForRole, getSession } from "../../_lib/auth";
import SignInForm from "./SignInForm";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; role?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next ?? "";
  const role = params.role === "admin" ? "admin" : "customer";
  const session = await getSession();

  if (session) {
    redirect(nextPath || defaultRedirectForRole(session.role));
  }

  return (
    <main className="sign-in-shell">
      <section className="page-header panel">
        <span className="eyebrow">Customer access</span>
        <h1>Sign in</h1>
        <p>
          Sign in now issues a real session and routes customers into the device portal while keeping
          operator access behind a separate admin role.
        </p>
      </section>

      <SignInForm defaultRole={role} nextPath={nextPath} />
    </main>
  );
}
