"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

type Props = {
  total: number;
  filtered: number;
  page: number;
  pageSize: number;
  totalPages: number;
  statusFilter: string;
  planFilter: string;
  searchFilter: string;
};

const PAGE_SIZES = [10, 25, 50, 100];

export function BillingFilters({
  total,
  filtered,
  page,
  pageSize,
  totalPages,
  statusFilter,
  planFilter,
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
      if (!("page" in updates)) next.delete("page");
      startTransition(() => {
        router.push(`?${next.toString()}`, { scroll: false });
      });
    },
    [router, params],
  );

  const hasFilters = statusFilter !== "all" || planFilter !== "all" || searchFilter !== "";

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
            placeholder="Search invoice ID…"
            defaultValue={searchFilter}
            onChange={(e) => push({ q: e.target.value || null })}
            aria-label="Search invoices"
          />
        </div>

        <div className="act-filter-selects">
          <label className="act-filter-label" htmlFor="filter-status">
            Status
          </label>
          <select
            id="filter-status"
            className="select act-filter-select"
            value={statusFilter}
            onChange={(e) => push({ status: e.target.value })}
          >
            <option value="all">All statuses</option>
            <option value="settled">Settled</option>
            <option value="pending">Pending</option>
            <option value="expired">Expired</option>
            <option value="invalid">Invalid</option>
          </select>

          <label className="act-filter-label" htmlFor="filter-plan">
            Plan
          </label>
          <select
            id="filter-plan"
            className="select act-filter-select"
            value={planFilter}
            onChange={(e) => push({ plan: e.target.value })}
          >
            <option value="all">All plans</option>
            <option value="free">Free</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm act-clear-btn"
              onClick={() => push({ status: null, plan: null, q: null })}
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
                  width="14"
                  height="14"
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
              <span className="pag-info pag-page">
                {page} / {totalPages || 1}
              </span>
              <button
                type="button"
                className="pag-btn"
                disabled={page >= totalPages}
                onClick={() => push({ page: String(page + 1) })}
                aria-label="Next page"
              >
                <svg
                  width="14"
                  height="14"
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
