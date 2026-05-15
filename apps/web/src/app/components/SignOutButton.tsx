"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignOutButton({ collapsed }: { collapsed?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.push("/sign-in");
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={busy}
      className="sb-item"
      title={collapsed ? "Sign out" : undefined}
      style={{ marginBottom: 2 }}
    >
      <span className="sb-item-icon">
        <svg viewBox="0 0 20 20" fill="currentColor" role="img" aria-label="Sign out">
          <path
            fillRule="evenodd"
            d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"
            clipRule="evenodd"
          />
        </svg>
      </span>
      <span className="sb-item-label">{busy ? "Signing out…" : "Sign out"}</span>
    </button>
  );
}
