import type { Metadata } from "next";
import { requireSession } from "../../_lib/auth";

import ProfileSettingsForm from "./ProfileSettingsForm";

export const metadata: Metadata = {
  title: "Profile",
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
      <div className="page-hdr">
        <div>
          <div className="page-title">Profile &amp; Security</div>
          <div className="page-sub">Update your display name and change your password.</div>
        </div>
        <div className="profile-avatar-chip">
          <div className="profile-avatar-sm">{initials(displayName)}</div>
          <div>
            <div className="profile-chip-name">{displayName}</div>
            <span className="badge badge-purple">Admin</span>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Account settings</div>
              <div className="card-sub">Change your display name and password here.</div>
            </div>
          </div>
          <div className="card-body">
            <ProfileSettingsForm email={account.email} initialName={account.name} />
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Session info</div>
          </div>
          <div className="card-body">
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Display name</span>
                <span className="kv-val">{displayName}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Email</span>
                <span className="kv-val kv-mono">{account.email}</span>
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
