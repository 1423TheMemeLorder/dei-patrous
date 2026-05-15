import { requireSession } from "../_lib/auth";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  await requireSession("customer", "/portal");
  return <>{children}</>;
}
