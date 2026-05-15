import { requireSession } from "../../_lib/auth";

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
      <div className="profile-wrap">
        <div className="profile-avatar-lg">{initials(displayName)}</div>
        <div className="profile-name">{displayName}</div>
        {account.name && <div className="profile-email">{account.email}</div>}
        <span className="badge badge-purple" style={{ marginTop: 4 }}>
          Admin
        </span>
      </div>

      <div className="card" style={{ maxWidth: 520 }}>
        <div className="card-hdr">
          <div className="card-title">Account details</div>
        </div>
        <div className="card-body">
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">Full name</span>
              <span className="kv-val">{account.name || "—"}</span>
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
  );
}
