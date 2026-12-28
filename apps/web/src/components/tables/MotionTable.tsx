"use client";
import * as React from "react";
import { RollingNumber } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { haptic, reducedMotion, shakeX, spring, springs } from "@/components/buttons/physics";
import "./tables.css";

export interface MotionColumn<T> {
  key: keyof T & string;
  header: string;
  sortable?: boolean;
  align?: "start" | "end" | "center";
  /** Cell content; defaults to the raw value. */
  render?: (row: T) => React.ReactNode;
  /** Value used for sorting; defaults to the raw value. */
  sortValue?: (row: T) => string | number;
  /** Lets the cell be edited in place. Return a message (or throw) to reject the value. */
  edit?: (row: T, value: string) => void | string | Promise<void | string>;
  /** e.g. "numeric" for number columns. */
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}

export interface SelectionAction<K> {
  label: string;
  onRun: (keys: K[]) => void;
  tone?: "default" | "danger";
}

export interface MotionTableProps<T, K extends string | number> {
  rows: T[];
  columns: MotionColumn<T>[];
  rowKey: (row: T) => K;
  /** Accessible caption (also shown above the table). */
  caption: string;
  selectable?: boolean;
  selectionActions?: SelectionAction<K>[];
  /** Turns on drag (and keyboard) reordering. Receives the keys in their new order. */
  onReorder?: (keys: K[]) => void;
  /** Content that opens under a row. */
  expand?: (row: T) => React.ReactNode;
  emptyText?: string;
  className?: string;
}

type Sort = { key: string; dir: 1 | -1 } | null;

/** Slides every row from where it was to where it is now, on a spring, whenever the order changes (FLIP). */
function useGlide(body: React.RefObject<HTMLTableSectionElement | null>, order: string) {
  const last = React.useRef(new Map<string, number>());
  React.useLayoutEffect(() => {
    const tb = body.current;
    if (!tb) return;
    const rows = Array.from(tb.querySelectorAll<HTMLTableRowElement>("tr[data-key]"));
    const now = new Map(rows.map((r) => [r.dataset.key ?? "", r.getBoundingClientRect().top]));
    if (!reducedMotion()) {
      for (const r of rows) {
        const before = last.current.get(r.dataset.key ?? "");
        const after = now.get(r.dataset.key ?? "");
        if (before === undefined || after === undefined || before === after || r.dataset.dragging) continue;
        const dy = before - after;
        spring(dy, 0, (y) => (r.style.translate = `0 ${y}px`), springs.snappy).done.then(() => (r.style.translate = ""));
      }
    }
    last.current = now;
  }, [body, order]);
  // Remember where rows are on screen right now (including any drag offsets), so the next glide starts there.
  return React.useCallback(() => {
    const tb = body.current;
    if (!tb) return;
    last.current = new Map(Array.from(tb.querySelectorAll<HTMLTableRowElement>("tr[data-key]")).map((r) => [r.dataset.key ?? "", r.getBoundingClientRect().top]));
  }, [body]);
}

/**
 * A table with motion that explains what changed: sorting glides each row to its new place, the header arrow flips on
 * a spring, rows can be dragged (or moved with the arrow keys on their handle) while the others make room, a row
 * can open to show details, cells can be edited where they stand (Enter saves with a green flash, Esc cancels, a
 * rejected value shakes), and a bar rises from the bottom with the number of selected rows and what can be done
 * with them. For big data sets with filters and saved views, keep using AdvancedDataTable.
 */
export function MotionTable<T, K extends string | number>({ rows, columns, rowKey, caption, selectable, selectionActions = [], onReorder, expand, emptyText = "ยังไม่มีข้อมูล", className }: MotionTableProps<T, K>) {
  const [sort, setSort] = React.useState<Sort>(null);
  const [selected, setSelected] = React.useState<Set<K>>(() => new Set());
  const [open, setOpen] = React.useState<Set<K>>(() => new Set());
  const [editing, setEditing] = React.useState<{ key: K; col: string } | null>(null);
  const [announce, setAnnounce] = React.useState("");
  const body = React.useRef<HTMLTableSectionElement>(null);
  const wrap = React.useRef<HTMLDivElement>(null);

  const view = React.useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    const value = (r: T) => (col?.sortValue ? col.sortValue(r) : (r[sort.key as keyof T] as unknown as string | number));
    return [...rows].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "th")) * sort.dir;
    });
  }, [rows, sort, columns]);
  const order = view.map((r) => String(rowKey(r))).join("|");
  const capture = useGlide(body, order);

  const cycle = (key: string) => setSort((s) => (!s || s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));
  const toggle = (k: K) => {
    const next = new Set(selected);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setSelected(next);
  };
  const allOn = view.length > 0 && view.every((r) => selected.has(rowKey(r)));
  const toggleAll = () => setSelected(allOn ? new Set() : new Set(view.map(rowKey)));
  const keys = view.map(rowKey);

  const move = (k: K, to: number) => {
    if (!onReorder) return;
    const from = keys.indexOf(k);
    if (from < 0 || to < 0 || to >= keys.length || from === to) return;
    const next = [...keys];
    next.splice(from, 1);
    next.splice(to, 0, k);
    setSort(null);
    onReorder(next);
    setAnnounce(`ย้ายไปลำดับที่ ${to + 1} จาก ${keys.length}`);
  };

  /* ---- drag to reorder ---- */
  const drag = React.useRef<{ key: K; row: HTMLTableRowElement; startY: number; height: number; from: number; to: number } | null>(null);
  const onGripDown = (e: React.PointerEvent<HTMLButtonElement>, k: K) => {
    if (e.button !== 0) return;
    const row = e.currentTarget.closest("tr");
    if (!row) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { key: k, row, startY: e.clientY, height: row.getBoundingClientRect().height, from: keys.indexOf(k), to: keys.indexOf(k) };
    row.dataset.dragging = "";
    body.current?.setAttribute("data-dragging", "");
    haptic(8);
  };
  const onGripMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const tb = body.current;
    if (!d || !tb) return;
    const dy = e.clientY - d.startY;
    d.row.style.translate = `0 ${dy}px`;
    const to = Math.max(0, Math.min(keys.length - 1, d.from + Math.round(dy / d.height)));
    if (to !== d.to) {
      d.to = to;
      haptic(4);
      // The rows in between step aside by one row height.
      tb.querySelectorAll<HTMLTableRowElement>("tr[data-key]").forEach((r, i) => {
        if (r === d.row) return;
        const shift = d.from < to ? (i > d.from && i <= to ? -d.height : 0) : i >= to && i < d.from ? d.height : 0;
        r.style.translate = shift ? `0 ${shift}px` : "";
      });
    }
  };
  const onGripUp = () => {
    const d = drag.current;
    const tb = body.current;
    if (!d || !tb) return;
    drag.current = null;
    delete d.row.dataset.dragging;
    tb.removeAttribute("data-dragging");
    if (d.to !== d.from) capture();
    tb.querySelectorAll<HTMLTableRowElement>("tr[data-key]").forEach((r) => {
      if (r !== d.row) r.style.translate = "";
    });
    if (d.to === d.from) {
      const from = parseFloat(d.row.style.translate.split(" ")[1] ?? "0") || 0;
      spring(from, 0, (y) => (d.row.style.translate = `0 ${y}px`), springs.snappy);
      return;
    }
    d.row.style.translate = "";
    move(d.key, d.to);
  };

  /* ---- inline edit ---- */
  const saveEdit = async (row: T, col: MotionColumn<T>, value: string, input: HTMLInputElement) => {
    if (!col.edit) return;
    let problem: string | undefined;
    try {
      const result: unknown = await col.edit(row, value);
      problem = typeof result === "string" && result ? result : undefined;
    } catch (err) {
      problem = err instanceof Error ? err.message : "บันทึกไม่ได้";
    }
    if (problem) {
      input.setCustomValidity(problem);
      input.reportValidity();
      haptic(30);
      shakeX(input.closest("td"));
      return;
    }
    const cell = input.closest("td");
    setEditing(null);
    haptic(10);
    if (cell) {
      cell.removeAttribute("data-saved");
      cell.getBoundingClientRect();
      cell.setAttribute("data-saved", "");
    }
    setAnnounce("บันทึกแล้ว");
  };

  const colCount = columns.length + (selectable ? 1 : 0) + (onReorder ? 1 : 0) + (expand ? 1 : 0);

  return (
    <div ref={wrap} className={cn("mt", className)}>
      <div className="mt-scroll" onScroll={(e) => e.currentTarget.toggleAttribute("data-scrolled", e.currentTarget.scrollTop > 0)}>
        <table className="mt-table">
          <caption className="mt-caption">{caption}</caption>
          <thead>
            <tr>
              {onReorder && <th className="mt-narrow"><span className="sr-only">จัดลำดับ</span></th>}
              {selectable && (
                <th className="mt-narrow">
                  <TickBox checked={allOn} onChange={toggleAll} label="เลือกทุกแถว" />
                </th>
              )}
              {columns.map((c) => {
                const dir = sort?.key === c.key ? sort.dir : 0;
                return (
                  <th key={c.key} data-align={c.align} aria-sort={dir === 1 ? "ascending" : dir === -1 ? "descending" : undefined}>
                    {c.sortable ? (
                      <button type="button" className="mt-sort" data-dir={dir || undefined} onClick={() => cycle(c.key)}>
                        {c.header}
                        <svg viewBox="0 0 24 24" aria-hidden className="mt-sort-arrow" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 19V5M6 11l6-6 6 6" />
                        </svg>
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
              {expand && <th className="mt-narrow"><span className="sr-only">รายละเอียด</span></th>}
            </tr>
          </thead>
          <tbody ref={body}>
            {view.length === 0 && (
              <tr>
                <td colSpan={colCount} className="mt-empty">{emptyText}</td>
              </tr>
            )}
            {view.map((row, index) => {
              const k = rowKey(row);
              const isOpen = open.has(k);
              return (
                <React.Fragment key={String(k)}>
                  <tr data-key={String(k)} data-selected={selected.has(k) || undefined} className="mt-row" style={{ "--i": index } as React.CSSProperties}>
                    {onReorder && (
                      <td className="mt-narrow">
                        <button
                          type="button"
                          className="mt-grip"
                          aria-label={`ลากหรือกดลูกศรขึ้นลงเพื่อย้ายแถว ลำดับที่ ${index + 1}`}
                          onPointerDown={(e) => onGripDown(e, k)}
                          onPointerMove={onGripMove}
                          onPointerUp={onGripUp}
                          onPointerCancel={onGripUp}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                              e.preventDefault();
                              const target = e.currentTarget;
                              move(k, index + (e.key === "ArrowUp" ? -1 : 1));
                              requestAnimationFrame(() => target.focus());
                            }
                          }}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden fill="currentColor"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>
                        </button>
                      </td>
                    )}
                    {selectable && (
                      <td className="mt-narrow">
                        <TickBox checked={selected.has(k)} onChange={() => toggle(k)} label={`เลือกแถวที่ ${index + 1}`} />
                      </td>
                    )}
                    {columns.map((c) => {
                      const isEditing = editing?.key === k && editing.col === c.key;
                      const raw = row[c.key];
                      return (
                        <td key={c.key} data-align={c.align}>
                          {c.edit && isEditing ? (
                            <input
                              className="mt-edit"
                              defaultValue={String(raw ?? "")}
                              inputMode={c.inputMode}
                              aria-label={`แก้ ${c.header}`}
                              ref={(el) => el?.focus()}
                              onInput={(e) => e.currentTarget.setCustomValidity("")}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveEdit(row, c, e.currentTarget.value, e.currentTarget);
                                }
                                if (e.key === "Escape") setEditing(null);
                              }}
                              onBlur={() => setEditing(null)}
                            />
                          ) : c.edit ? (
                            <button type="button" className="mt-cell-edit" onClick={() => setEditing({ key: k, col: c.key })} aria-label={`${c.header}: ${String(raw ?? "")} กดเพื่อแก้`}>
                              {c.render ? c.render(row) : String(raw ?? "")}
                              <svg viewBox="0 0 24 24" aria-hidden className="mt-pencil" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
                            </button>
                          ) : c.render ? (
                            c.render(row)
                          ) : (
                            String(raw ?? "")
                          )}
                        </td>
                      );
                    })}
                    {expand && (
                      <td className="mt-narrow">
                        <button
                          type="button"
                          className="mt-expand"
                          aria-expanded={isOpen}
                          aria-label={isOpen ? "ซ่อนรายละเอียด" : "ดูรายละเอียด"}
                          onClick={() => {
                            const next = new Set(open);
                            if (next.has(k)) next.delete(k);
                            else next.add(k);
                            setOpen(next);
                          }}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                        </button>
                      </td>
                    )}
                  </tr>
                  {expand && (
                    <tr className="mt-detail-row" data-open={isOpen || undefined} aria-hidden={!isOpen || undefined}>
                      <td colSpan={colCount}>
                        <div className="mt-detail">
                          <div className="mt-detail-inner">{isOpen && expand(row)}</div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {selectable && (
        <div className="mt-bar" data-on={selected.size > 0 || undefined} aria-hidden={selected.size === 0 || undefined}>
          <span>
            เลือกแล้ว <RollingNumber value={selected.size} /> แถว
          </span>
          <span className="mt-bar-actions">
            {selectionActions.map((a) => (
              <button key={a.label} type="button" tabIndex={selected.size ? 0 : -1} data-tone={a.tone} onClick={() => a.onRun([...selected])}>
                {a.label}
              </button>
            ))}
            <button type="button" tabIndex={selected.size ? 0 : -1} onClick={() => setSelected(new Set())}>ยกเลิกการเลือก</button>
          </span>
        </div>
      )}
      <span role="status" className="sr-only">{announce}</span>
    </div>
  );
}

/** A checkbox whose tick draws itself and whose box squeezes when checked. */
export function TickBox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="mt-tick" data-on={checked || undefined}>
      <input type="checkbox" checked={checked} onChange={onChange} aria-label={label} />
      <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5 10 17 19 7" pathLength={1} />
      </svg>
    </label>
  );
}
