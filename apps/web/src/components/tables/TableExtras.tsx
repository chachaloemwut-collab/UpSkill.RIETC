"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { haptic } from "@/components/buttons/physics";
import { replay } from "@/components/buttons/shared";
import { csvCell } from "@/lib/trainee-report";
import "./tables.css";

export interface CardColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  /** Plain value for CSV and for sorting; defaults to the rendered text when it is a string or number. */
  value?: (row: T) => string | number;
  /** The column that names the row: shown as the card's title on phones. */
  primary?: boolean;
  align?: "start" | "end";
  /** Starting width in px; columns can be dragged wider or narrower. */
  width?: number;
}

/* ---------- Table that becomes cards ---------- */
export interface CardTableProps<T> {
  rows: T[];
  columns: CardColumn<T>[];
  rowKey: (row: T) => string | number;
  caption: string;
  /** Below this width (of the table's own box, not the screen) rows turn into cards. Default 560. */
  cardBelow?: number;
  className?: string;
}

/**
 * ตารางที่กลายเป็นการ์ดบนจอแคบ: on a wide box it is a normal table whose columns can be dragged wider (double-click
 * the edge to fit the content, or use the arrow keys on it). When the box gets narrow, each row folds into a card
 * with the primary column as its title and the others as labelled lines, and the cards drop in one after another.
 * It watches its own width, so it works inside a side panel too.
 */
export function CardTable<T>({ rows, columns, rowKey, caption, cardBelow = 560, className }: CardTableProps<T>) {
  const wrap = React.useRef<HTMLDivElement>(null);
  const [cards, setCards] = React.useState(false);
  const [widths, setWidths] = React.useState<Record<string, number>>(() => Object.fromEntries(columns.filter((c) => c.width).map((c) => [c.key, c.width as number])));
  React.useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setCards(e.contentRect.width < cardBelow));
    ro.observe(el);
    return () => ro.disconnect();
  }, [cardBelow]);

  const startResize = (key: string, e: React.PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    const th = e.currentTarget.parentElement;
    if (!th) return;
    const x0 = e.clientX;
    const w0 = th.getBoundingClientRect().width;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    handle.dataset.drag = "";
    const move = (ev: PointerEvent) => setWidths((w) => ({ ...w, [key]: Math.max(64, Math.round(w0 + ev.clientX - x0)) }));
    const up = () => {
      delete handle.dataset.drag;
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };
  const fit = (key: string) => {
    const table = wrap.current?.querySelector("table");
    const i = columns.findIndex((c) => c.key === key);
    if (!table || i < 0) return;
    let max = 64;
    for (const n of table.querySelectorAll<HTMLElement>(`tr > :nth-child(${i + 1}) .ctb-in`)) max = Math.max(max, n.scrollWidth + 28);
    setWidths((w) => ({ ...w, [key]: Math.min(480, max) }));
  };

  return (
    <div ref={wrap} className={cn("ctb", className)} data-cards={cards || undefined}>
      <table>
        <caption className="ctb-caption">{caption}</caption>
        <colgroup>{columns.map((c) => <col key={c.key} style={widths[c.key] ? { width: widths[c.key] } : undefined} />)}</colgroup>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" data-align={c.align}>
                <span className="ctb-in">{c.header}</span>
                <span
                  className="ctb-resize"
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={`ปรับความกว้างคอลัมน์ ${c.header}`}
                  aria-valuenow={widths[c.key]}
                  tabIndex={0}
                  onPointerDown={(e) => startResize(c.key, e)}
                  onDoubleClick={() => fit(c.key)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    e.preventDefault();
                    const th = e.currentTarget.parentElement;
                    const now = widths[c.key] ?? th?.getBoundingClientRect().width ?? 120;
                    setWidths((w) => ({ ...w, [c.key]: Math.max(64, Math.round(now + (e.key === "ArrowRight" ? 16 : -16))) }));
                  }}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey(r)} style={{ "--i": i } as React.CSSProperties}>
              {columns.map((c) => (
                <td key={c.key} data-label={c.header} data-primary={c.primary || undefined} data-align={c.align}>
                  <span className="ctb-in">{c.render(r)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- CSV export ---------- */
/** Builds CSV text with a BOM, so Excel opens Thai text correctly. Cells go through the same `csvCell` as the admin report export. */
export function toCsv<T>(rows: T[], columns: Pick<CardColumn<T>, "header" | "value" | "render">[]) {
  const head = columns.map((c) => csvCell(c.header)).join(",");
  const body = rows.map((r) =>
    columns
      .map((c) => {
        const v = c.value ? c.value(r) : c.render(r);
        return csvCell(typeof v === "string" || typeof v === "number" ? String(v) : "");
      })
      .join(","),
  );
  return "\uFEFF" + [head, ...body].join("\r\n");
}

/**
 * ส่งออก CSV: the sheet icon fills row by row, then the file drops out of it with a bounce and the label says how
 * many rows went out. Text cells that start with = + - @ are kept as text, so they never run as formulas.
 */
export function CsvExportButton<T>({ rows, columns, filename = "ข้อมูล.csv", className }: { rows: T[]; columns: CardColumn<T>[]; filename?: string; className?: string }) {
  const [done, setDone] = React.useState(false);
  const btn = React.useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={btn}
      type="button"
      className={cn("csv", className)}
      data-done={done || undefined}
      onClick={() => {
        const blob = new Blob([toCsv(rows, columns)], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        replay(btn.current, "data-go");
        haptic(10);
        setDone(true);
        setTimeout(() => setDone(false), 2400);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="csv-icon" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 3h9l4 4v14H6z" />
        <path className="csv-rows" d="M9 11h7M9 14.5h7M9 18h4" />
      </svg>
      <span className="csv-label" aria-live="polite">{done ? `ส่งออก ${rows.length} แถวแล้ว` : "ส่งออก CSV"}</span>
    </button>
  );
}

/* ---------- Pager ---------- */
export interface FluidPagerProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** For the "21–30 of 120" line. */
  pageSize?: number;
  total?: number;
  className?: string;
}
const pagesToShow = (page: number, count: number): (number | "gap")[] => {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const set = new Set([1, count, page - 1, page, page + 1].filter((n) => n >= 1 && n <= count));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((n, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && n - prev > 1) out.push("gap");
    out.push(n);
  });
  return out;
};

/**
 * หน้าที่: the highlight glides to the new page number with a spring rather than jumping, the arrows nudge in their
 * direction when pressed, and the "แสดง 21–30 จาก 120" line turns like a meter. Far-away pages fold into "…".
 */
export function FluidPager({ page, pageCount, onPageChange, pageSize, total, className }: FluidPagerProps) {
  const items = pagesToShow(page, pageCount);
  const list = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState<{ x: number; w: number } | null>(null);
  React.useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-page="${page}"]`);
    if (!el) return;
    const measure = () => setPos({ x: el.offsetLeft, w: el.offsetWidth });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [page, pageCount]);
  const go = (p: number, e?: React.MouseEvent<HTMLButtonElement>) => {
    if (p < 1 || p > pageCount || p === page) return;
    if (e) replay(e.currentTarget, "data-nudge");
    onPageChange(p);
  };
  const from = pageSize && total ? (page - 1) * pageSize + 1 : 0;
  const to = pageSize && total ? Math.min(total, page * pageSize) : 0;
  return (
    <nav className={cn("pg", className)} aria-label="เลือกหน้า">
      {pageSize && total ? <span className="pg-range" aria-live="polite">แสดง {from.toLocaleString("th-TH")}–{to.toLocaleString("th-TH")} จาก {total.toLocaleString("th-TH")}</span> : null}
      <div className="pg-row">
        <button type="button" className="pg-step" data-dir="-1" aria-label="หน้าก่อน" disabled={page <= 1} onClick={(e) => go(page - 1, e)}>
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="m14.5 6-6 6 6 6" /></svg>
        </button>
        <div ref={list} className="pg-nums">
          <span className="pg-hi" aria-hidden style={pos ? { translate: `${pos.x}px 0`, width: pos.w } : { opacity: 0 }} />
          {items.map((it, i) =>
            it === "gap" ? (
              <span key={`g${i}`} className="pg-gap" aria-hidden>…</span>
            ) : (
              <button key={it} type="button" data-page={it} className="pg-num" aria-current={it === page ? "page" : undefined} aria-label={`หน้า ${it}`} onClick={() => go(it)}>
                {it}
              </button>
            ),
          )}
        </div>
        <button type="button" className="pg-step" data-dir="1" aria-label="หน้าถัดไป" disabled={page >= pageCount} onClick={(e) => go(page + 1, e)}>
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="m9.5 6 6 6-6 6" /></svg>
        </button>
      </div>
    </nav>
  );
}
