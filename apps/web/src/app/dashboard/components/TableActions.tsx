"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function TableActions({ children }: { children: React.ReactNode }) {
  return <div className="tbl-actions">{children}</div>;
}

export function ActionLink({ href, label, title }: { href: string; label: string; title?: string }) {
  return (
    <Link className="tbl-act-btn" href={href} prefetch={false} title={title}>
      {label}
    </Link>
  );
}

export function ActionExternalLink({ href, label, title }: { href: string; label: string; title?: string }) {
  return (
    <a className="tbl-act-btn" href={href} title={title}>
      {label}
    </a>
  );
}

export function CopyActionButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel?: string }) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      className={`tbl-act-btn${copied ? " copied" : ""}`}
      onClick={handleCopy}
      title={value}
      type="button"
    >
      {copied ? copiedLabel ?? "Copied" : label}
    </button>
  );
}

export function MutationActionButton({
  body,
  busyLabel,
  confirmMessage,
  endpoint,
  label,
  showResponseMessage,
}: {
  body: Record<string, string | number | boolean | null | undefined>;
  busyLabel?: string;
  confirmMessage?: string;
  endpoint: string;
  label: string;
  showResponseMessage?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleMutation() {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      return;
    }

    setPending(true);

    try {
      const response = await fetch(endpoint, {
        body: JSON.stringify(body),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        const payload = await response.text();
        throw new Error(payload || "Action failed.");
      }

      if (showResponseMessage) {
        const contentType = response.headers.get("content-type") ?? "";

        if (contentType.includes("application/json")) {
          const payload = (await response.json().catch(() => null)) as
            | { message?: string; previewUrl?: string }
            | null;

          if (payload?.message || payload?.previewUrl) {
            window.alert([payload.message, payload.previewUrl].filter(Boolean).join("\n\n"));
          }
        } else {
          const text = await response.text();
          if (text) {
            window.alert(text);
          }
        }
      }

      router.refresh();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Action failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <button className="tbl-act-btn" disabled={pending} onClick={handleMutation} type="button">
      {pending ? busyLabel ?? "Working…" : label}
    </button>
  );
}