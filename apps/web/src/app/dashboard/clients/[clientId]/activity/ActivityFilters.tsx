"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

type Props = {
  total: number;
  filtered: number;
  page: number;
  pageSize: number;
  totalPages: number;
  typeFilter: string;
  severityFilter: string;
  searchFilter: string;
};

const PAGE_SIZES = [15, 25, 50, 100];

export function ActivityFilters({
  total,
  filtered,
  page,
  pageSize,
  totalPages,
  typeFilter,
  severityFilter,
  searchFilter,
}: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const push = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === "" || v === "all") {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      // Reset page whenever a filter changes (unless we're explicitly changing page)
      if (!("page" in updates)) next.delete("page");
      startTransition(() => {
        router.push(`?${next.toString()}`, { scroll: false });
      });
    },
    [router, params],
  );

  const hasFilters = typeFilter !== "all" || severityFilter !== "all" || searchFilter !== "";

  const from = filtered === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, filtered);

  return (
    <div className="act-filter-block">
      {/* ── Filter bar ── */}
      <div className="act-filter-bar">
        <div className="act-search-wrap">
          <svg
            className="act-search-icon"
            width="14"
            height="14"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clipRule="evenodd"
            />
          </svg>
          <input
            type="search"
            className="act-search-input"
            placeholder="Search events…"
            defaultValue={searchFilter}
            onChange={(e) => push({ q: e.target.value || null })}
            aria-label="Search events"
          />
        </div>

        <div className="act-filter-selects">
          <label className="act-filter-label" htmlFor="filter-type">
            Type
          </label>
          <select
            id="filter-type"
            className="select act-filter-select"
            value={typeFilter}
            onChange={(e) => push({ type: e.target.value })}
          >
            <option value="all">All types</option>
            <option value="admin">Admin</option>
            <option value="connection">Connection</option>
            <option value="disconnect">Disconnect</option>
            <option value="auth">Auth</option>
          </select>

          <label className="act-filter-label" htmlFor="filter-severity">
            Severity
          </label>
          <select
            id="filter-severity"
            className="select act-filter-select"
            value={severityFilter}
            onChange={(e) => push({ severity: e.target.value })}
          >
            <option value="all">All severities</option>
            <option value="info">Info</option>
            <option value="warn">Warn</option>
            <option value="error">Error</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm act-clear-btn"
              onClick={() => push({ type: null, severity: null, q: null })}
            >
              <svg
                width="12"
                height="12"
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
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ── Table stats + pagination ── */}
      <div className={`act-table-bar${isPending ? " act-loading" : ""}`}>
        <div className="pag-info">
          {filtered === 0 ? (
            "No results"
          ) : (
            <>
              Showing{" "}
              <strong>
                {from}–{to}
              </strong>{" "}
              of <strong>{filtered}</strong>
              {filtered !== total && <> (filtered from {total})</>}
            </>
          )}
        </div>

        <div className="act-table-bar-right">
          <span className="pag-info">Rows</span>
          <select
            className="pag-rows"
            value={pageSize}
            onChange={(e) => push({ size: e.target.value, page: null })}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="pagination">
            <div className="pag-btns">
              <button
                type="button"
                className="pag-btn"
                disabled={page <= 1}
                onClick={() => push({ page: String(page - 1) })}
                aria-label="Previous page"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                // Always show first, last, current ± 1, and ellipsis
                let pageNum: number | null;
                if (totalPages <= 7) {
                  pageNum = i + 1;
                } else if (i === 0) {
                  pageNum = 1;
                } else if (i === 6) {
                  pageNum = totalPages;
                } else if (page <= 4) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 3) {
                  pageNum = totalPages - 6 + i;
                } else {
                  // center window: page-2 … page+2
                  pageNum = page - 3 + i;
                }
                const showEllipsis =
                  totalPages > 7 &&
                  ((i === 1 && (pageNum ?? 0) > 2) || (i === 5 && (pageNum ?? 0) < totalPages - 1));

                if (showEllipsis) {
                  return (
                    <span
                      key={`ellipsis-${i}`}
                      className="pag-btn"
                      style={{ cursor: "default", opacity: 0.5 }}
                    >
                      …
                    </span>
                  );
                }
                return (
                  <button
                    key={pageNum}
                    type="button"
                    className={`pag-btn${pageNum === page ? " active" : ""}`}
                    onClick={() => push({ page: String(pageNum) })}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                className="pag-btn"
                disabled={page >= totalPages}
                onClick={() => push({ page: String(page + 1) })}
                aria-label="Next page"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
