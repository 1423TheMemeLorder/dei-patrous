import type { CSSProperties, ReactNode } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type TdVariant = "primary" | "muted" | "mono" | "num" | "actions";

// ─── Table ────────────────────────────────────────────────────────────────────

/** Outer wrapper — handles overflow scroll and renders the <table> element. */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="tbl-wrap">
      <table className="tbl">{children}</table>
    </div>
  );
}

// ─── Header cell ──────────────────────────────────────────────────────────────

export function Th({
  children,
  width,
  style,
}: {
  children?: ReactNode;
  width?: number | string;
  style?: CSSProperties;
}) {
  const merged: CSSProperties | undefined =
    width !== undefined ? { width, ...style } : style;
  return (
    <th className="tbl-th" style={merged}>
      {children}
    </th>
  );
}

// ─── Body row ─────────────────────────────────────────────────────────────────

export function Tr({ children }: { children: ReactNode }) {
  return <tr className="tbl-tr">{children}</tr>;
}

// ─── Data cell ────────────────────────────────────────────────────────────────

export function Td({
  children,
  variant,
  colSpan,
  style,
  title,
}: {
  children?: ReactNode;
  variant?: TdVariant;
  colSpan?: number;
  style?: CSSProperties;
  title?: string;
}) {
  return (
    <td
      className={variant ? `tbl-td tbl-td--${variant}` : "tbl-td"}
      colSpan={colSpan}
      style={style}
      title={title}
    >
      {children}
    </td>
  );
}

// ─── Empty-state row ──────────────────────────────────────────────────────────

export function TableEmpty({
  colSpan,
  title,
  sub,
}: {
  colSpan: number;
  title: string;
  sub?: string;
}) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="tbl-empty">
          <div className="tbl-empty-title">{title}</div>
          {sub && <div className="tbl-empty-sub">{sub}</div>}
        </div>
      </td>
    </tr>
  );
}
