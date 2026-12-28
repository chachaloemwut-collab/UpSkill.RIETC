"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { haptic } from "@/components/buttons/physics";
import { useStoredValue } from "./storage";
import "./notify.css";

export interface FabAction {
  key: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

/* ---------- Speed dial ---------- */
export interface SpeedDialProps {
  actions: FabAction[];
  /** Name of the main button, e.g. "สร้างใหม่". */
  label: string;
  /** Slide out of the way while scrolling down, back on scrolling up. Default true. */
  hideOnScroll?: boolean;
  /** Fixed to the corner (default) or placed where it is in the page. */
  fixed?: boolean;
  className?: string;
}

/**
 * ปุ่มลอยที่กางเป็นเมนู: the plus turns into a cross and the actions spring out one after another, each with its
 * name beside it, behind a light veil that closes the menu when tapped. Esc closes it and returns focus to the
 * button; the arrow keys move between actions. While the page scrolls down the button ducks out of the way.
 */
export function SpeedDial({ actions, label, hideOnScroll = true, fixed = true, className }: SpeedDialProps) {
  const [open, setOpen] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const main = React.useRef<HTMLButtonElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const menuId = React.useId();

  React.useEffect(() => {
    if (!hideOnScroll) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) > 8) {
        setHidden(y > last && y > 120);
        last = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hideOnScroll]);

  const close = (focus = true) => {
    setOpen(false);
    if (focus) main.current?.focus();
  };
  const items = () => Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);

  return (
    <div className={cn("sd", fixed && "sd-fixed", className)} data-open={open || undefined} data-hidden={(hidden && !open) || undefined}>
      <div className="sd-veil" aria-hidden onClick={() => close(false)} />
      <ul
        ref={list}
        id={menuId}
        className="sd-list"
        role="menu"
        aria-label={label}
        onKeyDown={(e) => {
          const all = items();
          const i = all.indexOf(document.activeElement as HTMLButtonElement);
          if (e.key === "Escape") close();
          else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            // The list grows upward from the button, so ArrowUp goes away from it.
            all[(i + (e.key === "ArrowUp" ? -1 : 1) + all.length) % all.length]?.focus();
          }
        }}
      >
        {actions.map((a, i) => (
          <li key={a.key} role="none" style={{ "--i": actions.length - 1 - i } as React.CSSProperties}>
            <button
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              className="sd-item"
              onClick={() => {
                haptic(8);
                close();
                a.onSelect();
              }}
            >
              <span className="sd-name">{a.label}</span>
              <span className="sd-mini">{a.icon}</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        ref={main}
        type="button"
        className="sd-main"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => {
          haptic(10);
          const next = !open;
          setOpen(next);
          if (next) requestAnimationFrame(() => items().at(-1)?.focus());
        }}
        onKeyDown={(e) => e.key === "Escape" && open && close()}
      >
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </button>
    </div>
  );
}

/* ---------- Split button that remembers ---------- */
export interface SplitButtonProps {
  actions: FabAction[];
  /** Keep the last chosen action as the main one on this device. */
  rememberKey?: string;
  className?: string;
}

/**
 * ปุ่มแยกที่จำทางเลือก: the main part runs the current action; the arrow opens the other ways to do it. Picking one
 * runs it and slides it into the main part, so next time the one you use is a single tap away. The arrow flips as
 * the menu grows out of the button.
 */
export function SplitButton({ actions, rememberKey, className }: SplitButtonProps) {
  const [stored, setStored] = useStoredValue(rememberKey ? `upskill.split.${rememberKey}` : "upskill.split.-");
  const [picked, setPicked] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const menuId = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const caret = React.useRef<HTMLButtonElement>(null);
  const currentKey = picked ?? (rememberKey ? stored : null) ?? actions[0]?.key;
  const current = actions.find((a) => a.key === currentKey) ?? actions[0];

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  if (!current) return null;
  const others = actions.filter((a) => a.key !== current.key);
  return (
    <div ref={root} className={cn("spb", className)} data-open={open || undefined}>
      <button type="button" className="spb-main" onClick={() => current.onSelect()}>
        <span className="spb-face" key={current.key}>
          <span className="spb-icon" aria-hidden>{current.icon}</span>
          {current.label}
        </span>
      </button>
      <button
        ref={caret}
        type="button"
        className="spb-caret"
        aria-label="ทางเลือกอื่น"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <ul
        id={menuId}
        role="menu"
        className="spb-menu"
        onKeyDown={(e) => {
          const all = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
          const i = all.indexOf(document.activeElement as HTMLButtonElement);
          if (e.key === "Escape") {
            setOpen(false);
            caret.current?.focus();
          } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length]?.focus();
          }
        }}
      >
        {others.map((a, i) => (
          <li key={a.key} role="none" style={{ "--i": i } as React.CSSProperties}>
            <button
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              className="spb-item"
              onClick={() => {
                setPicked(a.key);
                if (rememberKey) setStored(a.key);
                setOpen(false);
                haptic(8);
                a.onSelect();
              }}
            >
              <span className="spb-icon" aria-hidden>{a.icon}</span>
              {a.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
