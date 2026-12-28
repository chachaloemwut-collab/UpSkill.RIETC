"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { haptic, springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import { useStoredValue } from "@/components/notify/storage";
import "./widgets.css";

export interface RailItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  /** Unread or waiting count, shown as a dot when folded and as a number when open. */
  count?: number;
  /** A second line shown only when open, e.g. the latest message. */
  hint?: string;
  href?: string;
  onSelect?: () => void;
}
export interface GlassRailProps {
  items: RailItem[];
  /** Items under a thin line at the bottom, e.g. settings. */
  footer?: RailItem[];
  active: string;
  onActiveChange?: (key: string) => void;
  title?: string;
  /** Remember open/folded on this device. */
  rememberKey?: string;
  className?: string;
}

/**
 * แถบเมนูข้างแบบกระจกฝ้า: a frosted panel that folds into a slim rail of icons and opens back into names with a
 * spring in its width. A soft light follows the pointer from row to row, the current page has a pill that glides
 * to it, and counts appear as dots when folded. Folded, hovering or focusing an icon slides its name and count out
 * beside it. The fold state can be remembered per device.
 */
export function GlassRail({ items, footer = [], active, onActiveChange, title = "เมนู", rememberKey, className }: GlassRailProps) {
  const [stored, setStored] = useStoredValue(rememberKey ? `upskill.rail.${rememberKey}` : "upskill.rail.-");
  const [openHere, setOpenHere] = React.useState<boolean | null>(null);
  const open = openHere ?? (rememberKey ? stored !== "folded" : true);
  const panel = React.useRef<HTMLElement>(null);
  const width = React.useRef<number | null>(null);
  const springs$ = useSprings();
  const listRef = React.useRef<HTMLDivElement>(null);
  const [glow, setGlow] = React.useState<{ y: number; h: number } | null>(null);
  const [pill, setPill] = React.useState<{ y: number; h: number } | null>(null);

  React.useLayoutEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-key="${CSS.escape(active)}"]`);
    if (!list || !el) return;
    const measure = () => setPill({ y: el.offsetTop, h: el.offsetHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [active, open]);

  const toggle = () => {
    const el = panel.current;
    const next = !open;
    if (el) {
      const from = width.current ?? el.offsetWidth;
      const openW = Number.parseFloat(getComputedStyle(el).getPropertyValue("--rail-open")) || 248;
      springs$.run("w", from, next ? openW : 68, (w) => {
        width.current = w;
        el.style.width = `${w}px`;
      }, springs.snappy).then(() => {
        el.style.width = "";
        width.current = null;
      });
    }
    setOpenHere(next);
    if (rememberKey) setStored(next ? "open" : "folded");
    haptic(8);
  };

  const row = (it: RailItem) => {
    const isActive = it.key === active;
    const body = (
      <>
        <span className="gl-icon" aria-hidden>{it.icon}{!!it.count && <i className="gl-dot" />}</span>
        <span className="gl-text">
          <span className="gl-name">{it.label}</span>
          {it.hint && <span className="gl-hint">{it.hint}</span>}
        </span>
        {!!it.count && <span className="gl-count">{it.count > 99 ? "99+" : it.count}</span>}
        <span className="gl-tip" role="tooltip">{it.label}{it.count ? ` · ${it.count}` : ""}</span>
      </>
    );
    const common = {
      "data-key": it.key,
      className: "gl-row",
      "aria-current": isActive ? ("page" as const) : undefined,
      "aria-label": open ? undefined : `${it.label}${it.count ? ` ${it.count} รายการ` : ""}`,
      onPointerEnter: (e: React.PointerEvent<HTMLElement>) => setGlow({ y: e.currentTarget.offsetTop, h: e.currentTarget.offsetHeight }),
      onFocus: (e: React.FocusEvent<HTMLElement>) => setGlow({ y: e.currentTarget.offsetTop, h: e.currentTarget.offsetHeight }),
      onClick: () => {
        onActiveChange?.(it.key);
        it.onSelect?.();
      },
    };
    return it.href ? <a key={it.key} href={it.href} {...common}>{body}</a> : <button key={it.key} type="button" {...common}>{body}</button>;
  };

  return (
    <nav ref={panel} className={cn("gl", className)} data-open={open ? "" : "false"} aria-label={title}>
      <div className="gl-head">
        <span className="gl-title">{title}</span>
        <button type="button" className="gl-fold" aria-expanded={open} aria-label={open ? "พับเมนู" : "กางเมนู"} onClick={toggle}>
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="m14.5 6-6 6 6 6" /></svg>
        </button>
      </div>
      <div ref={listRef} className="gl-list" onPointerLeave={() => setGlow(null)}>
        <span className="gl-pill" aria-hidden style={pill ? { translate: `0 ${pill.y}px`, height: pill.h } : { opacity: 0 }} />
        <span className="gl-glow" aria-hidden style={glow ? { translate: `0 ${glow.y}px`, height: glow.h, opacity: 1 } : { opacity: 0 }} />
        {items.map(row)}
        {footer.length > 0 && <hr className="gl-sep" />}
        {footer.map(row)}
      </div>
    </nav>
  );
}
