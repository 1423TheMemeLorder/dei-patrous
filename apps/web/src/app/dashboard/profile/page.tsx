import type { Metadata } from "next";
import { requireSession } from "../../_lib/auth";

import ProfileSettingsForm from "./ProfileSettingsForm";

export const metadata: Metadata = {
  title: "Workspace Settings",
};

function initials(str: string) {
  return str
    .split(" ")
    .map((p) => p[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function fmtDate(iso: string) {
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

  return (
    <div className="app-content">
      <div className="profile-hero">
        <div className="profile-wrap">
          <div className="profile-avatar-lg">{initials(displayName)}</div>
          <div>
            <div className="profile-name">Workspace settings</div>
            <div className="profile-note">
              Update your display name and password without leaving the dashboard.
            </div>
          </div>
        </div>
        <div className="profile-chip-row">
          <span className="badge badge-accent">Admin console</span>
          <span className="badge badge-gray">{account.email}</span>
        </div>
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Identity & security</div>
              <div className="card-sub">
                This is the only place you should need for account changes.
              </div>
            </div>
          </div>
          <div className="card-body">
            <ProfileSettingsForm email={account.email} initialName={account.name} />
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Session & access</div>
              <div className="card-sub">Useful account context without wasting the whole page.</div>
            </div>
          </div>
          <div className="card-body">
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Current name</span>
                <span className="kv-val">{displayName}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Email</span>
                <span className="kv-val" style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>
                  {account.email}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Role</span>
                <span className="kv-val">
                  <span className="badge badge-purple">Admin</span>
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Session started</span>
                <span className="kv-val">{fmtDate(createdAt)}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Session expires</span>
                <span className="kv-val">{fmtDate(expiresAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
