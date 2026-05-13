"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignOutButton({
  children,
  className,
  ...props
}: {
  children: ReactNode;
  className?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type">) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (busy) {
      return;
    }

    setBusy(true);
    try {
      await fetch("/api/auth/sign-out", {
        method: "POST",
      });
    } finally {
      router.push("/sign-in");
      router.refresh();
      setBusy(false);
    }
  }

  return (
    <button {...props} className={className} disabled={busy || props.disabled} onClick={handleClick} type="button">
      {children}
    </button>
  );
}