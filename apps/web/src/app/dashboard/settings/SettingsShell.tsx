"use client";

import { useState } from "react";

type Section = "platform" | "policies" | "danger";

interface Config {
  nodeEnv: string;
  apiUrl: string;
  appOrigin: string;
  btcpay: string | null;
  sessionTtl: number;
  staleAfter: number;
  clientDeviceLimit: number;
}

function EnvBadge({ value }: { value: string }) {
  const cls =
    value === "production"
      ? "badge badge-green"
      : value === "development"
        ? "badge badge-blue"
        : "badge badge-yellow";
  return <span className={cls}>{value}</span>;
}

/* ── Nav item ──────────────────────────────────────────────── */
function NavItem({
  id,
  active,
  onClick,
  children,
}: {
  id: Section;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`stg2-nav-item${active ? " stg2-nav-item--active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </button>
  );
}

/* ── Platform section ──────────────────────────────────────── */
function PlatformSection({ config }: { config: Config }) {
  const endpoints = [
    {
      key: "ENVIRONMENT",
      value: <EnvBadge value={config.nodeEnv} />,
      dot: config.nodeEnv === "production" ? "green" : "yellow",
    },
    {
      key: "APP_ORIGIN",
      value: <span className="stg2-mono">{config.appOrigin}</span>,
      dot: "blue",
    },
    {
      key: "API_BASE_URL",
      value: <span className="stg2-mono">{config.apiUrl}</span>,
      dot: "green",
    },
    {
      key: "BTCPAY_SERVER_URL",
      value: config.btcpay ? (
        <span className="stg2-mono">{config.btcpay}</span>
      ) : (
        <span className="badge badge-yellow">Not configured</span>
      ),
      dot: config.btcpay ? "green" : "yellow",
    },
  ] as const;

  return (
    <div className="stg2-section">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--blue">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8M12 17v4" />
          </svg>
        </div>
        <div>
          <div className="stg2-section-title">Platform</div>
          <div className="stg2-section-sub">Runtime environment and service endpoints</div>
        </div>
      </div>

      <div className="stg2-endpoint-table">
        {endpoints.map(({ key, value, dot }) => (
          <div key={key} className="stg2-endpoint-row">
            <div className="stg2-endpoint-left">
              <span className={`dot dot-${dot}`} />
              <span className="stg2-endpoint-key">{key}</span>
            </div>
            <div className="stg2-endpoint-val">{value}</div>
          </div>
        ))}
      </div>

      <p className="stg2-section-note">
        These values are read from environment variables at build time and cannot be changed here.
      </p>
    </div>
  );
}

/* ── Policies section ──────────────────────────────────────── */
function PoliciesSection({ config }: { config: Config }) {
  const { sessionTtl, staleAfter } = config;
  const sessionDays = (sessionTtl / 24).toFixed(1).replace(/\.0$/, "");
  const staleMin =
    staleAfter >= 60
      ? `${(staleAfter / 60).toFixed(1).replace(/\.0$/, "")} min`
      : `${staleAfter}s`;

  return (
    <div className="stg2-section">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--purple">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        </div>
        <div>
          <div className="stg2-section-title">Policies</div>
          <div className="stg2-section-sub">Session lifetime and node health thresholds</div>
        </div>
        <span className="badge badge-gray" style={{ marginLeft: "auto" }}>
          Read-only
        </span>
      </div>

      <div className="stg2-dials">
        {/* Session TTL */}
        <div className="stg2-dial">
          <div className="stg2-dial-eyebrow">Session TTL</div>
          <div className="stg2-dial-display">
            <span className="stg2-dial-num">{sessionTtl}</span>
            <span className="stg2-dial-unit">h</span>
          </div>
          <div className="stg2-dial-sub">{sessionDays} days</div>
          <div className="stg2-dial-tags">
            <span className="stg2-dial-applies">Applies to</span>
            <span className="badge badge-purple">Admin</span>
            <span className="badge badge-gray">Customer</span>
          </div>
          <div className="stg2-dial-hint">
            <code className="stg2-code">SESSION_TTL_HOURS</code> — web env
          </div>
        </div>

        <div className="stg2-dials-sep" aria-hidden="true" />

        {/* Node health */}
        <div className="stg2-dial">
          <div className="stg2-dial-eyebrow">Node health stale</div>
          <div className="stg2-dial-display">
            <span className="stg2-dial-num">{staleAfter}</span>
            <span className="stg2-dial-unit">s</span>
          </div>
          <div className="stg2-dial-sub">{staleMin}</div>
          <div className="stg2-dial-tags">
            <span className="stg2-dial-applies">Offline after</span>
            <span className="stg2-dial-inline-num">600s</span>
            <span className="stg2-dial-applies">· 10 min</span>
          </div>
          <div className="stg2-dial-hint">
            <code className="stg2-code">NODE_STALE_AFTER_SECONDS</code> — API env
          </div>
        </div>
      </div>

      <div className="stg2-endpoint-table" style={{ borderTop: "1px solid var(--border)" }}>
        <div className="stg2-endpoint-row">
          <div className="stg2-endpoint-left">
            <span className="dot dot-green" />
            <span className="stg2-endpoint-key">CLIENT_DEVICE_LIMIT</span>
          </div>
          <div className="stg2-endpoint-val">
            <span className="stg2-mono">{config.clientDeviceLimit} devices per user</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Danger section ────────────────────────────────────────── */
function DangerSection() {
  return (
    <div className="stg2-section stg2-section--danger">
      <div className="stg2-section-hdr">
        <div className="stg2-section-icon stg2-section-icon--red">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <div>
          <div className="stg2-section-title stg2-section-title--red">Danger zone</div>
          <div className="stg2-section-sub">Irreversible or high-impact actions</div>
        </div>
      </div>

      <div className="stg2-danger-action">
        <div className="stg2-danger-action-body">
          <div className="stg2-danger-action-title">Revoke all sessions</div>
          <div className="stg2-danger-action-sub">
            Immediately invalidates every active admin and customer session. All users will be
            signed out and must authenticate again.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-danger"
          disabled
          title="Not yet implemented"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
            <line x1="12" y1="2" x2="12" y2="12" />
          </svg>
          Revoke all sessions
        </button>
      </div>
    </div>
  );
}

/* ── Shell ─────────────────────────────────────────────────── */
export function SettingsShell({ config }: { config: Config }) {
  const [section, setSection] = useState<Section>("platform");

  const navItems: { id: Section; label: string; icon: React.ReactNode }[] = [
    {
      id: "platform",
      label: "Platform",
      icon: (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      ),
    },
    {
      id: "policies",
      label: "Policies",
      icon: (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
    },
    {
      id: "danger",
      label: "Danger",
      icon: (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
  ];

  return (
    <div className="app-content">
      <div className="stg2-page-hdr">
        <div className="stg2-page-title">Settings</div>
        <div className="stg2-page-sub">Platform configuration and runtime policy</div>
      </div>

      <div className="stg2-layout">
        {/* ── Left nav rail ── */}
        <nav className="stg2-nav" aria-label="Settings sections">
          <div className="stg2-nav-label">Sections</div>
          {navItems.map(({ id, label, icon }) => (
            <NavItem key={id} id={id} active={section === id} onClick={() => setSection(id)}>
              <span className="stg2-nav-icon">{icon}</span>
              <span className="stg2-nav-label-text">{label}</span>
              {id === "danger" && <span className="stg2-nav-danger-dot" aria-hidden="true" />}
              {section === id && (
                <svg
                  className="stg2-nav-chevron"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              )}
            </NavItem>
          ))}
        </nav>

        {/* ── Right panel ── */}
        <div className="stg2-panel">
          {section === "platform" && <PlatformSection config={config} />}
          {section === "policies" && <PoliciesSection config={config} />}
          {section === "danger" && <DangerSection />}
        </div>
      </div>
    </div>
  );
}
