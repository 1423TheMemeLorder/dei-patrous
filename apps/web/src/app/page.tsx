import { redirect } from "next/navigation";

import { getSession } from "./_lib/auth";

export default async function RootPage() {
  const session = await getSession();

  if (session?.role === "admin") {
    redirect("/dashboard");
  }

  if (session?.role === "customer") {
    redirect("/portal");
  }

  redirect("/sign-in");
}
