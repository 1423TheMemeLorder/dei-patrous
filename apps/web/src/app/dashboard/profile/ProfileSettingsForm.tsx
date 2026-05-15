"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ProfileSettingsForm({
  email,
  initialName,
}: {
  email: string;
  initialName: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = name.trim();
    const wantsPasswordChange = Boolean(currentPassword || newPassword || confirmPassword);

    if (!trimmedName) {
      setError("Display name is required.");
      return;
    }

    if (wantsPasswordChange) {
      if (!currentPassword) {
        setError("Enter your current password to set a new one.");
        return;
      }
      if (newPassword.length < 8) {
        setError("New password must be at least 8 characters.");
        return;
      }
      if (newPassword !== confirmPassword) {
        setError("New password confirmation does not match.");
        return;
      }
    }

    setBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          currentPassword: wantsPasswordChange ? currentPassword : undefined,
          name: trimmedName,
          newPassword: wantsPasswordChange ? newPassword : undefined,
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to update account settings.");
        return;
      }

      setSuccess(wantsPasswordChange ? "Profile and password updated." : "Profile updated.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-field">
        <label className="form-label" htmlFor="profile-name">
          Display name
        </label>
        <input
          id="profile-name"
          className="input w-full"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="profile-email">
          Email
        </label>
        <input id="profile-email" className="input w-full" value={email} disabled readOnly />
      </div>

      <div className="profile-form-divider">Security</div>

      <div className="form-field">
        <label className="form-label" htmlFor="profile-current-password">
          Current password
        </label>
        <input
          id="profile-current-password"
          type="password"
          className="input w-full"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="Required only when changing password"
        />
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="profile-new-password">
            New password
          </label>
          <input
            id="profile-new-password"
            type="password"
            className="input w-full"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="At least 8 characters"
          />
        </div>
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="profile-confirm-password">
            Confirm password
          </label>
          <input
            id="profile-confirm-password"
            type="password"
            className="input w-full"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Repeat the new password"
          />
        </div>
      </div>

      <div className="profile-form-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}