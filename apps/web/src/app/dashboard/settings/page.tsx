import type { Metadata } from "next";
import { requireSession } from "../../_lib/auth";

export const metadata: Metadata = {
  title: "Settings",
};

function EnvBadge({ value }: { value: string }) {
  const cls =
    value === "production"
      ? "badge badge-green"
      : value === "development"
        ? "badge badge-blue"
        : "badge badge-yellow";
  return <span className={cls}>{value}</span>;
}

export default async function SettingsPage() {
  await requireSession("admin", "/sign-in");

  const nodeEnv = process.env.NODE_ENV ?? "development";
  const apiUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  const sessionTtl = Number(process.env.SESSION_TTL_HOURS ?? 336);
  const staleAfter = Number(process.env.NODE_STALE_AFTER_SECONDS ?? 90);
  const btcpay = process.env.BTCPAY_SERVER_URL;
  const appOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN ?? process.env.APP_ORIGIN ?? "http://localhost:3000";

  const sessionDays = (sessionTtl / 24).toFixed(1).replace(/\.0$/, "");
  const staleMin = staleAfter >= 60 ? `${(staleAfter / 60).toFixed(1).replace(/\.0$/, "")} min` : `${staleAfter}s`;

  return (
    <div className="app-content">
      <div className="page-hdr">
        <div>
          <div className="page-title">Settings</div>
          <div className="page-sub">Platform configuration and runtime policy.</div>
        </div>
      </div>

      <div className="settings-grid">
        {/* ── Platform ── */}
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Platform</div>
              <div className="card-sub">Runtime environment and service endpoints.</div>
            </div>
          </div>
          <div className="card-body">
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Environment</span>
                <span className="kv-val"><EnvBadge value={nodeEnv} /></span>
              </div>
              <div className="kv-row">
                <span className="kv-key">App origin</span>
                <span className="kv-val kv-mono">{appOrigin}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">API base URL</span>
                <span className="kv-val kv-mono">{apiUrl}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">BTCPay Server</span>
                <span className="kv-val">
                  {btcpay ? (
                    <span className="kv-mono">{btcpay}</span>
                  ) : (
                    <span className="badge badge-yellow">Not configured</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Sessions ── */}
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Session policy</div>
              <div className="card-sub">How long admin and customer sessions remain valid.</div>
            </div>
            <span className="badge badge-gray">Read-only</span>
          </div>
          <div className="card-body">
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Session TTL</span>
                <span className="kv-val">
                  <span className="settings-val-strong">{sessionTtl}h</span>
                  <span className="settings-val-note">({sessionDays} days)</span>
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Applies to</span>
                <span className="kv-val" style={{ display: "flex", gap: 6 }}>
                  <span className="badge badge-purple">Admin</span>
                  <span className="badge badge-gray">Customer</span>
                </span>
              </div>
            </div>
            <p className="settings-hint">
              Change <code className="settings-code">SESSION_TTL_HOURS</code> in your environment to adjust session duration. Requires a restart.
            </p>
          </div>
        </div>

        {/* ── Node policy ── */}
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Node health policy</div>
              <div className="card-sub">Controls when nodes are considered stale or offline.</div>
            </div>
            <span className="badge badge-gray">Read-only</span>
          </div>
          <div className="card-body">
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Stale threshold</span>
                <span className="kv-val">
                  <span className="settings-val-strong">{staleAfter}s</span>
                  <span className="settings-val-note">({staleMin} without heartbeat → stale)</span>
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Offline threshold</span>
                <span className="kv-val">
                  <span className="settings-val-strong">600s</span>
                  <span className="settings-val-note">(10 min without heartbeat → offline)</span>
                </span>
              </div>
            </div>
            <p className="settings-hint">
              Adjust <code className="settings-code">NODE_STALE_AFTER_SECONDS</code> in the API environment. Requires a restart.
            </p>
          </div>
        </div>

        {/* ── Danger zone ── */}
        <div className="card settings-danger-card">
          <div className="card-hdr">
            <div>
              <div className="card-title" style={{ color: "var(--red)" }}>Danger zone</div>
              <div className="card-sub">Irreversible or high-impact actions.</div>
            </div>
          </div>
          <div className="card-body">
            <div className="settings-danger-row">
              <div>
                <div className="settings-danger-label">Sign out all sessions</div>
                <div className="settings-danger-sub">Invalidates every active admin and customer session immediately.</div>
              </div>
              <button type="button" className="btn btn-danger btn-sm" disabled title="Not yet implemented">
                Revoke all sessions
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
