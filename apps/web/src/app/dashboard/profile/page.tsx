import type { Metadata } from "next";
import { requireSession } from "../../_lib/auth";

import { ProfileNameForm, ProfilePasswordForm } from "./ProfileForms";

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
          <div className="page-title">Profile</div>
          <div className="page-sub">Manage your account identity and credentials.</div>
        </div>
      </div>

      {/* Identity card */}
      <div className="card pf-identity-card">
        <div className="pf-identity-inner">
          <div className="pf-avatar">{initials(displayName)}</div>
          <div className="pf-identity-body">
            <div className="pf-identity-name">{displayName}</div>
            <div className="pf-identity-email">{account.email}</div>
            <div className="pf-identity-row">
              <span className="badge badge-purple">Admin</span>
              <span className="pf-identity-sep">·</span>
              <span className="pf-identity-meta">
                Session started {fmtDate(createdAt)}
              </span>
              <span className="pf-identity-sep">·</span>
              <span className="pf-identity-meta">
                Expires {fmtDate(expiresAt)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Edit grid */}
      <div className="pf-edit-grid">
        {/* Display name */}
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Display name</div>
              <div className="card-sub">How you appear across the platform.</div>
            </div>
          </div>
          <div className="card-body">
            <ProfileNameForm initialName={account.name} />
          </div>
        </div>

        {/* Change password */}
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-title">Change password</div>
              <div className="card-sub">Update your login credentials.</div>
            </div>
          </div>
          <div className="card-body">
            <ProfilePasswordForm />
          </div>
        </div>
      </div>
    </div>
  );
}
