"use client";

import Link from "next/link";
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