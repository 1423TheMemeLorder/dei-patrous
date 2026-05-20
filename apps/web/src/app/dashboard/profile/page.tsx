import type { Metadata } from "next";
import { requireSession } from "../../_lib/auth";
import { ProfileTabs } from "./ProfileForms";

export const metadata: Metadata = { title: "Profile" };

function initials(str: string) {
  return str
    .split(" ")
    .map((p) => p[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function fmtShort(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function ProfilePage() {
  const session = await requireSession("admin", "/sign-in");
  const { account, createdAt, expiresAt } = session;
  const displayName = account.name || account.email;

  const startMs = new Date(createdAt).getTime();
  const endMs = new Date(expiresAt).getTime();
  const nowMs = Date.now();
  const elapsed = Math.min(100, Math.max(0, ((nowMs - startMs) / (endMs - startMs)) * 100));
  const remaining = Math.max(0, endMs - nowMs);
  const remHours = Math.floor(remaining / 3_600_000);
  const remDays = Math.floor(remHours / 24);
  const remDisplay =
    remDays > 0 ? `${remDays}d ${remHours % 24}h remaining` : `${remHours}h remaining`;
  const pct = Math.round(elapsed);

  return (
    <div className="app-content">
      {/* ── Hero ────────────────────────────── */}
      <div className="pf2-hero">
        <div className="pf2-hero-grid" aria-hidden="true" />
        <div className="pf2-hero-glow" aria-hidden="true" />

        <div className="pf2-hero-inner">
          {/* Avatar */}
          <div className="pf2-avatar-wrap">
            <div className="pf2-avatar-ring pf2-avatar-ring--outer" aria-hidden="true" />
            <div className="pf2-avatar-ring pf2-avatar-ring--inner" aria-hidden="true" />
            <div className="pf2-avatar">{initials(displayName)}</div>
          </div>

          {/* Identity */}
          <div className="pf2-hero-identity">
            <div className="pf2-hero-name">{displayName}</div>
            <div className="pf2-hero-email">{account.email}</div>
            <div className="pf2-hero-chips">
              <span className="badge badge-purple">Admin</span>
              <span className="pf2-hero-since">Active since {fmtShort(createdAt)}</span>
            </div>
          </div>

          {/* Session vault */}
          <div className="pf2-session-vault">
            <div className="pf2-sv-header">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>Session</span>
              <span className="pf2-sv-remain">{remDisplay}</span>
            </div>
            <div className="pf2-sv-track">
              <div className="pf2-sv-fill" style={{ width: `${pct}%` }} />
              <div className="pf2-sv-head" style={{ left: `${pct}%` }} aria-hidden="true" />
            </div>
            <div className="pf2-sv-dates">
              <span>{fmtShort(createdAt)}</span>
              <span>{fmtShort(expiresAt)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabbed forms ─────────────────────── */}
      <ProfileTabs initialEmail={account.email} initialName={account.name} />
    </div>
  );
}
