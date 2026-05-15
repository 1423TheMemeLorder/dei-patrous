import { requireSession } from "../_lib/auth";
import DashboardNav from "./DashboardNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("admin", "/dashboard");
  return (
    <div className="app-shell">
      <DashboardNav adminName={session.account.name || session.account.email} />
      <div className="app-main">{children}</div>
    </div>
  );
}
