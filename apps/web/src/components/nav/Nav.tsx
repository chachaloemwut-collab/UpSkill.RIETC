"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { haptic, spring, springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import "./nav.css";

export interface NavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  href?: string;
  badge?: number;
}

/* Moves an indicator from its current box to `to` with a stretch: the leading edge springs ahead and the trailing
   edge follows a little later, so it reads as a drop of liquid moving rather than a block sliding. */
function useStretchIndicator() {
  const el = React.useRef<HTMLSpanElement>(null);
  const box = React.useRef<{ a: number; b: number } | null>(null);
  const springs$ = useSprings();
  const moveTo = (a: number, b: number, axis: "x" | "y" = "x") => {
      const node = el.current;
      if (!node) return;
      const paint = () => {
        const c = box.current;
        if (!c) return;
        if (axis === "x") {
          node.style.translate = `${c.a}px 0`;
          node.style.width = `${Math.max(4, c.b - c.a)}px`;
        } else {
          node.style.translate = `0 ${c.a}px`;
          node.style.height = `${Math.max(4, c.b - c.a)}px`;
        }
      };
      const from = box.current;
      if (!from) {
        box.current = { a, b };
        paint();
        node.dataset.ready = "";
        return;
      }
      const forward = a > from.a;
      const lead = { stiffness: 520, damping: 30, mass: 1 };
      const trail = { stiffness: 260, damping: 26, mass: 1 };
      springs$.run("a", from.a, a, (v) => { if (box.current) { box.current.a = v; paint(); } }, forward ? trail : lead);
      springs$.run("b", from.b, b, (v) => { if (box.current) { box.current.b = v; paint(); } }, forward ? lead : trail);
  };
  return { el, moveTo };
}

/* ---------- Bottom navigation ---------- */
export interface BottomNavProps {
  items: NavItem[];
  active: string;
  onActiveChange?: (key: string) => void;
  /** Duck out of the way while scrolling down. Default true. */
  hideOnScroll?: boolean;
  /** Fixed to the bottom of the screen (default) or placed in the page. */
  fixed?: boolean;
  className?: string;
}

/**
 * แถบนำทางล่างบนมือถือ: a pill stretches like a drop from the old tab to the new one, the new icon gives a small
 * hop, and only the active tab shows its name, so five tabs still fit a narrow phone. Badges pop on change. It
 * leaves room for the phone's home bar and slides away while reading downward.
 */
export function BottomNav({ items, active, onActiveChange, hideOnScroll = true, fixed = true, className }: BottomNavProps) {
  const list = React.useRef<HTMLUListElement>(null);
  const { el, moveTo } = useStretchIndicator();
  const [hidden, setHidden] = React.useState(false);

  React.useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const place = () => {
      const li = ul.querySelector<HTMLElement>(`[data-key="${CSS.escape(active)}"] .bn-link`);
      if (li) moveTo(li.offsetLeft, li.offsetLeft + li.offsetWidth);
    };
    const ro = new ResizeObserver(place);
    ro.observe(ul);
    place();
    return () => ro.disconnect();
  }, [active, moveTo]);

  React.useEffect(() => {
    if (!hideOnScroll) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 10) return;
      setHidden(y > last && y > 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hideOnScroll]);

  return (
    <nav className={cn("bn", fixed && "bn-fixed", className)} data-hidden={hidden || undefined} aria-label="เมนูหลัก">
      <ul ref={list} className="bn-list">
        <span ref={el} className="bn-pill" aria-hidden />
        {items.map((it) => {
          const on = it.key === active;
          const inner = (
            <>
              <span className="bn-icon" key={on ? "on" : "off"} aria-hidden>{it.icon}{!!it.badge && <i className="bn-badge" key={it.badge}>{it.badge > 99 ? "99+" : it.badge}</i>}</span>
              <span className="bn-label">{it.label}</span>
            </>
          );
          const props = {
            className: "bn-link",
            "aria-current": on ? ("page" as const) : undefined,
            "aria-label": it.badge ? `${it.label} ${it.badge} รายการใหม่` : undefined,
            onClick: () => {
              if (!on) haptic(8);
              onActiveChange?.(it.key);
            },
          };
          return (
            <li key={it.key} data-key={it.key} data-on={on || undefined}>
              {it.href ? <a href={it.href} {...props}>{inner}</a> : <button type="button" {...props}>{inner}</button>}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ---------- Spring tabs ---------- */
export interface SpringTab {
  key: string;
  label: string;
  content: React.ReactNode;
  count?: number;
}

/**
 * แท็บ: the underline stretches toward the new tab and catches up with itself, and the new panel slides in from the
 * side it comes from. Arrow keys, Home and End move between tabs; on a phone the panel can be swiped left or right.
 */
export function SpringTabs({ tabs, defaultKey, label, className }: { tabs: SpringTab[]; defaultKey?: string; label: string; className?: string }) {
  const [active, setActive] = React.useState(defaultKey ?? tabs[0]?.key ?? "");
  const [dir, setDir] = React.useState(1);
  const list = React.useRef<HTMLDivElement>(null);
  const { el, moveTo } = useStretchIndicator();
  const baseId = React.useId();
  const swipe = React.useRef<{ x: number; y: number } | null>(null);
  const idx = Math.max(0, tabs.findIndex((t) => t.key === active));

  React.useLayoutEffect(() => {
    const wrap = list.current;
    if (!wrap) return;
    const place = () => {
      const b = wrap.querySelector<HTMLElement>(`[data-key="${CSS.escape(active)}"]`);
      if (b) moveTo(b.offsetLeft + 10, b.offsetLeft + b.offsetWidth - 10);
    };
    const ro = new ResizeObserver(place);
    ro.observe(wrap);
    place();
    return () => ro.disconnect();
  }, [active, moveTo]);

  const go = (i: number, focus = false) => {
    const t = tabs[(i + tabs.length) % tabs.length];
    if (!t || t.key === active) return;
    setDir(i > idx ? 1 : -1);
    setActive(t.key);
    if (focus) list.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(t.key)}"]`)?.focus();
  };
  const current = tabs[idx];
  return (
    <div className={cn("stb", className)}>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        className="stb-list"
        onKeyDown={(e) => {
          const map: Record<string, number> = { ArrowRight: idx + 1, ArrowLeft: idx - 1, Home: 0, End: tabs.length - 1 };
          const to = map[e.key];
          if (to === undefined) return;
          e.preventDefault();
          go(to, true);
        }}
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            data-key={t.key}
            role="tab"
            type="button"
            id={`${baseId}-t-${t.key}`}
            aria-selected={t.key === active}
            aria-controls={`${baseId}-p-${t.key}`}
            tabIndex={t.key === active ? 0 : -1}
            className="stb-tab"
            onClick={() => go(tabs.indexOf(t))}
          >
            {t.label}
            {t.count !== undefined && <span className="stb-count">{t.count}</span>}
          </button>
        ))}
        <span ref={el} className="stb-line" aria-hidden />
      </div>
      {current && (
        <div
          key={current.key}
          role="tabpanel"
          id={`${baseId}-p-${current.key}`}
          aria-labelledby={`${baseId}-t-${current.key}`}
          tabIndex={0}
          className="stb-panel"
          data-dir={dir}
          onPointerDown={(e) => {
            if (e.pointerType === "touch") swipe.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const s = swipe.current;
            swipe.current = null;
            if (!s) return;
            const dx = e.clientX - s.x;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) go(idx + (dx < 0 ? 1 : -1));
          }}
        >
          {current.content}
        </div>
      )}
    </div>
  );
}

/* ---------- Back to top ---------- */
/**
 * กลับขึ้นบน: appears after the page has been scrolled a screen down, with a ring around it that fills as the page
 * is read. Pressing it lifts the arrow like a little launch and glides the page back to the top (jumps straight
 * there when reduced motion is on), then moves focus to the top of the page.
 */
export function BackToTop({ threshold = 600, className }: { threshold?: number; className?: string }) {
  const [shown, setShown] = React.useState(false);
  const ring = React.useRef<SVGCircleElement>(null);
  const btn = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      ring.current?.style.setProperty("stroke-dashoffset", String(100 - p * 100));
      setShown(window.scrollY > threshold);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const first = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", onScroll);
    };
  }, [threshold]);
  return (
    <button
      ref={btn}
      type="button"
      className={cn("btt", className)}
      data-shown={shown || undefined}
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown || undefined}
      aria-label="กลับขึ้นด้านบน"
      onClick={() => {
        const b = btn.current;
        if (b) {
          b.removeAttribute("data-launch");
          void b.offsetWidth;
          b.setAttribute("data-launch", "");
        }
        haptic(10);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) window.scrollTo(0, 0);
        else spring(window.scrollY, 0, (y) => window.scrollTo(0, y), { ...springs.firm, stiffness: 140 });
        const main = document.querySelector<HTMLElement>("main, h1, body");
        main?.setAttribute("tabindex", main.getAttribute("tabindex") ?? "-1");
        main?.focus({ preventScroll: true });
      }}
    >
      <svg viewBox="0 0 44 44" aria-hidden className="btt-ring">
        <circle cx="22" cy="22" r="20" className="btt-track" />
        <circle ref={ring} cx="22" cy="22" r="20" className="btt-bar" pathLength={100} />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden className="btt-arrow" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
    </button>
  );
}
