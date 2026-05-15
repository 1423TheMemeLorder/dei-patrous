import { redirect } from "next/navigation";
import { defaultRedirectForRole, getSession } from "./_lib/auth";

export default async function RootPage() {
  const session = await getSession();
  if (session) {
    redirect(defaultRedirectForRole(session.role));
  }
  redirect("/sign-in");
}
