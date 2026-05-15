"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function TableActions({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      const close = () => setOpen(false);
      document.addEventListener("click", close, { once: true });
    }, 0);
    return () => clearTimeout(id);
  }, [open]);

  function openMenu() {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    setOpen((o) => !o);
  }

  return (
    <div className="ta-wrap">
      <button
        type="button"
        ref={triggerRef}
        className="ta-trigger"
        onClick={openMenu}
        aria-label="Row actions"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>
      {open && (
        <div
          className="ta-menu"
          role="presentation"
          style={{ position: "fixed", top: pos.top, right: pos.right }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function ActionLink({
  href,
  label,
  icon,
}: { href: string; label: string; icon?: React.ReactNode }) {
  return (
    <Link href={href} className="btn btn-ghost btn-xs" title={label}>
      {icon}
      {label}
    </Link>
  );
}

export function ActionExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-xs">
      {label}
    </a>
  );
}

export function CopyActionButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function doCopy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <button type="button" className="btn btn-ghost btn-xs" onClick={doCopy}>
      {copied ? (
        <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      ) : (
        <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
          <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
        </svg>
      )}
      {copied ? "Copied!" : label}
    </button>
  );
}

export function MutationActionButton({
  action,
  url,
  label,
  variant = "ghost",
  confirm: confirmMsg,
  onDone,
}: {
  action: string;
  url: string;
  label: string;
  variant?: "ghost" | "danger" | "success";
  confirm?: string;
  onDone?: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        alert(d.error ?? "Action failed.");
        return;
      }
      onDone?.();
      window.location.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`btn btn-${variant} btn-xs`}
      onClick={handleClick}
      disabled={busy}
    >
      {busy ? "…" : label}
    </button>
  );
}
