"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";

import { AlertModal, ConfirmModal } from "../../components/ConfirmModal";

type ConfirmConfig = {
  title: string;
  message: string;
  confirmLabel: string;
  variant: "danger" | "primary";
  onConfirm: () => void;
};

const TableActionsContext = createContext<{
  requestConfirm: (config: ConfirmConfig) => void;
  requestDialog: (renderDialog: (close: () => void) => React.ReactNode) => void;
} | null>(null);

export function useTableActions() {
  return useContext(TableActionsContext);
}

function EyeIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
      <path
        fillRule="evenodd"
        d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M5 3a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V9a1 1 0 10-2 0v6H5V5h6a1 1 0 100-2H5z"
        clipRule="evenodd"
      />
      <path
        fillRule="evenodd"
        d="M12 3a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 11-2 0V5.414l-5.293 5.293a1 1 0 01-1.414-1.414L14.586 4H13a1 1 0 01-1-1z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function mutationIcon(action: string, variant: "ghost" | "danger" | "success") {
  if (action === "send-reset-email") {
    // Email icon — sends a password reset email to the client
    return (
      <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
        <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
      </svg>
    );
  }

  if (action.includes("reset")) {
    return (
      <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M15.312 11.424a5 5 0 11-1.117-5.196 1 1 0 10 1.61-1.184A7 7 0 103 10h1a1 1 0 100-2H.5a.5.5 0 00-.5.5V12a1 1 0 102 0v-1a5 5 0 018.938 3.002 1 1 0 001.997.13 6.97 6.97 0 00-.623-2.708z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  if (variant === "success") {
    return (
      <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  if (variant === "danger") {
    return (
      <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M8.257 3.099c.765-1.36 2.72-1.36 3.486 0l6.518 11.591c.75 1.334-.213 2.99-1.742 2.99H3.48c-1.53 0-2.492-1.656-1.742-2.99L8.257 3.1zM11 13a1 1 0 10-2 0 1 1 0 002 0zm-1-6a1 1 0 00-1 1v3a1 1 0 102 0V8a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  return (
    <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.707a1 1 0 00-1.414-1.414L9 10.172 7.707 8.879a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function TableActions({
  children,
  label = "Operations",
}: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmConfig | null>(null);
  const [pendingDialog, setPendingDialog] = useState<
    ((close: () => void) => React.ReactNode) | null
  >(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function requestConfirm(config: ConfirmConfig) {
    setOpen(false);
    setPendingConfirm(config);
  }

  function requestDialog(renderDialog: (close: () => void) => React.ReactNode) {
    setOpen(false);
    setPendingDialog(() => renderDialog);
  }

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
    setPos({ top: rect.bottom + 6, right: window.innerWidth - rect.right });
    setOpen((o) => !o);
  }

  return (
    <TableActionsContext.Provider value={{ requestConfirm, requestDialog }}>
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
            role="menu"
            style={{ position: "fixed", top: pos.top, right: pos.right }}
          >
            <div className="ta-menu-header">{label}</div>
            {children}
          </div>
        )}
      </div>
      {pendingConfirm && (
        <ConfirmModal
          open
          title={pendingConfirm.title}
          message={pendingConfirm.message}
          confirmLabel={pendingConfirm.confirmLabel}
          variant={pendingConfirm.variant}
          onConfirm={() => {
            const cfg = pendingConfirm;
            setPendingConfirm(null);
            cfg.onConfirm();
          }}
          onCancel={() => setPendingConfirm(null)}
        />
      )}
      {pendingDialog?.(() => setPendingDialog(null))}
    </TableActionsContext.Provider>
  );
}

export function ActionLink({
  href,
  label,
  icon,
}: { href: string; label: string; icon?: React.ReactNode }) {
  return (
    <Link href={href} className="btn btn-ghost btn-xs" title={label} prefetch>
      {icon ?? <EyeIcon />}
      {label}
    </Link>
  );
}

export function ActionExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-xs">
      <ExternalIcon />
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
  const router = useRouter();
  const tableActionsCtx = useTableActions();
  const [busy, setBusy] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runAction() {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setErrorMsg(d.error ?? "Action failed.");
        return;
      }
      onDone?.();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const confirmVariant = variant === "danger" ? "danger" : "primary";

  function handleClick(e: React.MouseEvent) {
    if (confirmMsg) {
      e.stopPropagation();
      if (tableActionsCtx) {
        // Delegate to TableActions so the modal outlives the dropdown
        tableActionsCtx.requestConfirm({
          title: label,
          message: confirmMsg,
          confirmLabel: label,
          variant: confirmVariant,
          onConfirm: () => void runAction(),
        });
      } else {
        // Standalone usage (outside a dropdown)
        setShowConfirm(true);
      }
    } else {
      void runAction();
    }
  }

  return (
    <>
      {/* Fallback modal — only used when rendered outside a TableActions dropdown */}
      {!tableActionsCtx && (
        <ConfirmModal
          open={showConfirm}
          title={label}
          message={confirmMsg ?? ""}
          confirmLabel={label}
          variant={confirmVariant}
          onConfirm={() => {
            setShowConfirm(false);
            void runAction();
          }}
          onCancel={() => setShowConfirm(false)}
        />
      )}
      <AlertModal
        open={errorMsg !== null}
        message={errorMsg ?? ""}
        onClose={() => setErrorMsg(null)}
      />
      <button
        type="button"
        className={`btn btn-${variant} btn-xs`}
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
      >
        {!busy && mutationIcon(action, variant)}
        {busy ? "…" : label}
      </button>
    </>
  );
}
