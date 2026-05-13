"use client";

type Props = {
  page: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
  onPageSize: (s: number) => void;
};

export function Pagination({ page, total, pageSize, onPage, onPageSize }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const pages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
  }

  return (
    <div className="tbl-pagination">
      <span className="tbl-pg-info">
        {total === 0 ? "No results" : `${start}–${end} of ${total}`}
      </span>
      <div className="tbl-pg-controls">
        <button className="tbl-pg-btn" type="button" disabled={page === 1} onClick={() => onPage(1)}>«</button>
        <button className="tbl-pg-btn" type="button" disabled={page === 1} onClick={() => onPage(page - 1)}>‹</button>
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`d${i}`} className="tbl-pg-dots">…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`tbl-pg-btn${p === page ? " active" : ""}`}
              onClick={() => onPage(p as number)}
            >
              {p}
            </button>
          )
        )}
        <button className="tbl-pg-btn" type="button" disabled={page === totalPages} onClick={() => onPage(page + 1)}>›</button>
        <button className="tbl-pg-btn" type="button" disabled={page === totalPages} onClick={() => onPage(totalPages)}>»</button>
      </div>
      <select
        className="tbl-select"
        value={pageSize}
        onChange={(e) => { onPageSize(Number(e.target.value)); onPage(1); }}
        aria-label="Rows per page"
      >
        <option value={10}>10 rows</option>
        <option value={25}>25 rows</option>
        <option value={50}>50 rows</option>
      </select>
    </div>
  );
}
