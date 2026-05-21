"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { useTableActions } from "../components/TableActions";

const REACTIVATION_OPTIONS = [
  { value: "7", label: "7 days", hint: "Short manual restoration" },
  { value: "30", label: "30 days", hint: "Default monthly access" },
  { value: "90", label: "90 days", hint: "Quarterly grace window" },
  { value: "365", label: "1 year", hint: "Extended manual restore" },
  { value: "custom", label: "Custom end date", hint: "Pick a specific date for access to end" },
  { value: "forever", label: "Forever", hint: "No automatic expiry" },
] as const;

type ReactivationActionButtonProps = {
  clientId: string;
  clientName: string;
  url: string;
  className?: string;
  label?: string;
  onDone?: ((nextStatus: string) => void) | undefined;
};

function todayInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function nextMonthInputValue() {
  const nextMonth = new Date();
  nextMonth.setDate(nextMonth.getDate() + 30);
  const year = nextMonth.getFullYear();
  const month = `${nextMonth.getMonth() + 1}`.padStart(2, "0");
  const day = `${nextMonth.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateInputToIso(dateValue: string) {
  const [yearText = "", monthText = "", dayText = ""] = dateValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  return new Date(year, month - 1, day, 23, 59, 59, 999).toISOString();
}

function ReactivationDialog({
  clientId,
  clientName,
  url,
  onClose,
  onDone,
}: ReactivationActionButtonProps & { onClose: () => void }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selection, setSelection] = useState<(typeof REACTIVATION_OPTIONS)[number]["value"]>("30");
  const [customDate, setCustomDate] = useState(nextMonthInputValue());
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, mounted, onClose]);

  if (!mounted) {
    return null;
  }

  async function handleConfirm() {
    setBusy(true);
    setErrorMsg(null);

    try {
      if (selection === "custom" && !customDate) {
        setErrorMsg("Pick an end date for the reactivation window.");
        setBusy(false);
        return;
      }

      const reactivationPeriodDays =
        selection === "forever" ? null : selection === "custom" ? undefined : Number(selection);
      const reactivationEndsAt = selection === "custom" ? dateInputToIso(customDate) : undefined;
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "reactivate", reactivationPeriodDays, reactivationEndsAt }),
      });

      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMsg(body.error ?? "Reactivation failed.");
        return;
      }

      onDone?.("active");
      onClose();
      router.refresh();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reactivation-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div className="modal" style={{ width: 460 }}>
        <div className="modal-hdr">
          <div className="modal-title" id="reactivation-modal-title">
            Reactivate client
          </div>
          {!busy && (
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          )}
        </div>

        <div className="modal-body">
          <p style={{ color: "var(--text-2)", fontSize: 13, lineHeight: 1.6, margin: "0 0 16px" }}>
            Choose how long <strong style={{ color: "var(--text-1)" }}>{clientName}</strong> should
            stay active after reactivation.
          </p>
          {errorMsg && (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              {errorMsg}
            </div>
          )}

          <div className="form-field" style={{ marginBottom: 12 }}>
            <label htmlFor={`reactivation-period-${clientId}`} className="form-label">
              Access window
            </label>
            <select
              id={`reactivation-period-${clientId}`}
              className="select"
              style={{ width: "100%" }}
              value={selection}
              onChange={(event) =>
                setSelection(event.target.value as (typeof REACTIVATION_OPTIONS)[number]["value"])
              }
              disabled={busy}
            >
              {REACTIVATION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {selection === "custom" && (
            <div className="form-field" style={{ marginBottom: 12 }}>
              <label htmlFor={`reactivation-date-${clientId}`} className="form-label">
                Access until
              </label>
              <input
                id={`reactivation-date-${clientId}`}
                type="date"
                className="input"
                style={{ width: "100%" }}
                min={todayInputValue()}
                value={customDate}
                onChange={(event) => setCustomDate(event.target.value)}
                disabled={busy}
              />
              <div className="form-hint" style={{ marginTop: 8 }}>
                Active from today until the end of the selected date.
              </div>
            </div>
          )}

          <div className="form-hint">
            {REACTIVATION_OPTIONS.find((option) => option.value === selection)?.hint}
          </div>
        </div>

        <div className="modal-ftr">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-success" onClick={handleConfirm} disabled={busy}>
            {busy ? "Reactivating…" : "Reactivate"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function ReactivationActionButton({
  clientId,
  clientName,
  url,
  className = "btn btn-success btn-xs",
  label = "Reactivate",
  onDone,
}: ReactivationActionButtonProps) {
  const tableActions = useTableActions();
  const [open, setOpen] = useState(false);

  function showDialog() {
    if (tableActions) {
      tableActions.requestDialog((close) => (
        <ReactivationDialog
          clientId={clientId}
          clientName={clientName}
          url={url}
          onClose={close}
          onDone={onDone}
        />
      ));
      return;
    }

    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={(event) => {
          event.stopPropagation();
          showDialog();
        }}
      >
        <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
        {label}
      </button>
      {open && (
        <ReactivationDialog
          clientId={clientId}
          clientName={clientName}
          url={url}
          onClose={() => setOpen(false)}
          onDone={onDone}
        />
      )}
    </>
  );
}
