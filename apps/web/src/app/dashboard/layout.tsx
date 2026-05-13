import { requireSession } from "../_lib/auth";

import Sidebar from "./Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayoutInner>{children}</DashboardLayoutInner>;
}

async function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const session = await requireSession("admin", "/dashboard");

  return (
    <div className="dash-root">
      {/* ── Sidebar ──────────────────────────────────── */}
      <Sidebar operatorName={session.account.name} />

      {/* ── Main ─────────────────────────────────────── */}
      <div className="dash-content">{children}</div>
    </div>
  );
}
