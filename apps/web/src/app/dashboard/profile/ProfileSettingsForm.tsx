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
          placeholder="Your full name"
        />
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="profile-email">
          Email <span style={{ color: "var(--text-4)", fontWeight: 400 }}>(read-only)</span>
        </label>
        <input id="profile-email" className="input w-full" value={email} disabled readOnly />
      </div>

      <div className="profile-form-divider">
        <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" style={{ marginRight: 6 }}>
          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
        </svg>
        Change password
      </div>
      <p className="profile-form-hint">Leave these blank if you only want to update your name.</p>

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
          placeholder="Required when changing password"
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
            Confirm new password
          </label>
          <input
            id="profile-confirm-password"
            type="password"
            className="input w-full"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Repeat new password"
          />
        </div>
      </div>

      <div className="profile-form-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ animation: "spin 0.8s linear infinite" }}>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
              Saving…
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M7.707 10.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V6h5a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2h5v5.586l-1.293-1.293z" />
              </svg>
              Save changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}