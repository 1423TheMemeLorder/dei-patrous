"use client";

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
  onPageSize?: (n: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = Math.min((page - 1) * pageSize + 1, total);
  const end = Math.min(page * pageSize, total);

  function pages(): (number | "…")[] {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const p: (number | "…")[] = [1];
    if (page > 3) p.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      p.push(i);
    }
    if (page < totalPages - 2) p.push("…");
    p.push(totalPages);
    return p;
  }

  return (
    <div className="pagination">
      <div className="pag-info">{total === 0 ? "No results" : `${start}–${end} of ${total}`}</div>
      {onPageSize && (
        <select
          className="pag-rows"
          value={pageSize}
          onChange={(e) => onPageSize(Number(e.target.value))}
        >
          <option value={10}>10 / pg</option>
          <option value={25}>25 / pg</option>
          <option value={50}>50 / pg</option>
          <option value={100}>100 / pg</option>
        </select>
      )}
      <div className="pag-btns">
        <button
          type="button"
          className="pag-btn"
          disabled={page === 1}
          onClick={() => onPage(1)}
          title="First"
        >
          «
        </button>
        <button
          type="button"
          className="pag-btn"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
          title="Previous"
        >
          ‹
        </button>
        {pages().map((p, i, arr) =>
          p === "…" ? (
            <span
              key={`gap-${arr[i - 1] ?? 0}-${arr[i + 1] ?? 0}`}
              className="pag-btn"
              style={{ cursor: "default", pointerEvents: "none" }}
            >
              …
            </span>
          ) : (
            <button
              type="button"
              key={p}
              className={`pag-btn${p === page ? " active" : ""}`}
              onClick={() => onPage(p as number)}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          className="pag-btn"
          disabled={page === totalPages}
          onClick={() => onPage(page + 1)}
          title="Next"
        >
          ›
        </button>
        <button
          type="button"
          className="pag-btn"
          disabled={page === totalPages}
          onClick={() => onPage(totalPages)}
          title="Last"
        >
          »
        </button>
      </div>
    </div>
  );
}
