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
  const appOrigin =
    process.env.NEXT_PUBLIC_APP_ORIGIN ?? process.env.APP_ORIGIN ?? "http://localhost:3000";

  const sessionDays = (sessionTtl / 24).toFixed(1).replace(/\.0$/, "");
  const staleMin =
    staleAfter >= 60
      ? `${(staleAfter / 60).toFixed(1).replace(/\.0$/, "")} min`
      : `${staleAfter}s`;

  return (
    <div className="app-content">
      <div className="page-hdr">
        <div>
          <div className="page-title">Settings</div>
          <div className="page-sub">Platform configuration and runtime policy.</div>
        </div>
      </div>

      <div className="stg-stack">
        {/* ── Platform ─────────────────────────────────── */}
        <div className="card">
          <div className="card-hdr">
            <div className="stg-card-hdr-inner">
              <div className="stg-section-icon">
                <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M2 5a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm14 1a1 1 0 11-2 0 1 1 0 012 0zM2 13a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2zm14 1a1 1 0 11-2 0 1 1 0 012 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <div className="card-title">Platform</div>
                <div className="card-sub">Runtime environment and service endpoints.</div>
              </div>
            </div>
          </div>
          <div className="card-body stg-table-body">
            <div className="stg-row">
              <span className="stg-label">Environment</span>
              <span className="stg-val">
                <EnvBadge value={nodeEnv} />
              </span>
            </div>
            <div className="stg-row">
              <span className="stg-label">App origin</span>
              <span className="stg-val stg-mono">{appOrigin}</span>
            </div>
            <div className="stg-row">
              <span className="stg-label">API base URL</span>
              <span className="stg-val stg-mono">{apiUrl}</span>
            </div>
            <div className="stg-row">
              <span className="stg-label">BTCPay Server</span>
              <span className="stg-val">
                {btcpay ? (
                  <span className="stg-mono">{btcpay}</span>
                ) : (
                  <span className="badge badge-yellow">Not configured</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* ── Policies ─────────────────────────────────── */}
        <div className="card">
          <div className="card-hdr">
            <div className="stg-card-hdr-inner">
              <div className="stg-section-icon">
                <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10 2a1 1 0 00-1 1v1a1 1 0 002 0V3a1 1 0 00-1-1zM4 4h3a3 3 0 006 0h3a2 2 0 012 2v9a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zm2.5 7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm2.45 4a2.5 2.5 0 10-4.9 0h4.9zM12 9a1 1 0 100 2h3a1 1 0 100-2h-3zm-1 4a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <div className="card-title">Policies</div>
                <div className="card-sub">Session lifetime and node health thresholds.</div>
              </div>
            </div>
            <span className="badge badge-gray">Read-only</span>
          </div>
          <div className="card-body">
            <div className="stg-policies">
              {/* Session policy */}
              <div className="stg-policy-block">
                <div className="stg-policy-label">Session TTL</div>
                <div className="stg-policy-value">
                  <span className="stg-num">{sessionTtl}h</span>
                  <span className="stg-num-note">{sessionDays} days</span>
                </div>
                <div className="stg-policy-applies">
                  <span className="stg-policy-applies-label">Applies to</span>
                  <span className="badge badge-purple">Admin</span>
                  <span className="badge badge-gray">Customer</span>
                </div>
                <div className="stg-policy-hint">
                  Set <code className="stg-code">SESSION_TTL_HOURS</code> in the web environment.
                </div>
              </div>

              <div className="stg-policy-divider" />

              {/* Node policy */}
              <div className="stg-policy-block">
                <div className="stg-policy-label">Node health</div>
                <div className="stg-policy-value">
                  <span className="stg-num">{staleAfter}s</span>
                  <span className="stg-num-note">stale after {staleMin}</span>
                </div>
                <div className="stg-policy-applies">
                  <span className="stg-policy-applies-label">Offline at</span>
                  <span className="stg-num-sm">600s</span>
                  <span className="stg-num-note">10 min no heartbeat</span>
                </div>
                <div className="stg-policy-hint">
                  Set <code className="stg-code">NODE_STALE_AFTER_SECONDS</code> in the API environment.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Danger zone ──────────────────────────────── */}
        <div className="card stg-danger-card">
          <div className="card-hdr">
            <div className="stg-card-hdr-inner">
              <div className="stg-section-icon stg-section-icon--red">
                <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <div className="card-title" style={{ color: "var(--red)" }}>
                  Danger zone
                </div>
                <div className="card-sub">Irreversible or high-impact actions.</div>
              </div>
            </div>
          </div>
          <div className="card-body">
            <div className="stg-danger-row">
              <div>
                <div className="stg-danger-title">Revoke all sessions</div>
                <div className="stg-danger-sub">
                  Invalidates every active admin and customer session immediately.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled
                title="Not yet implemented"
              >
                Revoke all sessions
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

