import Sidebar from "./Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dash-root">
      {/* ── Sidebar ──────────────────────────────────── */}
      <Sidebar />

      {/* ── Main ─────────────────────────────────────── */}
      <div className="dash-content">{children}</div>
    </div>
  );
}
