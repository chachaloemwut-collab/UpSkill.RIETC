"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { haptic, spring, springs } from "@/components/buttons/physics";
import "./notify.css";

export type ToastTone = "default" | "success" | "error" | "warning" | "loading";
export interface MotionToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** ms before it leaves by itself; 0 keeps it until dismissed. Loading toasts never leave by themselves. */
  duration?: number;
  /** One action, e.g. เลิกทำ. Running it closes the toast. */
  action?: { label: string; onClick: () => void };
  /** Replaces the tone icon, e.g. the BrandSignal the old toasts can show. */
  icon?: React.ReactNode;
}
interface Item extends MotionToastInput {
  id: number;
  leaving?: boolean;
  /** Bumped when the toast is updated, to replay its icon. */
  rev: number;
}

/* A tiny store, so toasts can be raised from anywhere (handlers, server action results) without a provider. */
let items: Item[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => items;
const empty: Item[] = [];
const MAX = 4;

function add(t: MotionToastInput) {
  const id = nextId++;
  items = [...items, { ...t, id, rev: 0 }].slice(-MAX);
  emit();
  return id;
}
function update(id: number, t: Partial<MotionToastInput>) {
  items = items.map((x) => (x.id === id ? { ...x, ...t, rev: x.rev + 1 } : x));
  emit();
}
function dismiss(id: number) {
  items = items.map((x) => (x.id === id ? { ...x, leaving: true } : x));
  emit();
}
function remove(id: number) {
  items = items.filter((x) => x.id !== id);
  emit();
}

/**
 * Raise a toast: `motionToast({ title, tone })`. Returns its id. `motionToast.promise(p, {...})` shows one toast
 * that spins while `p` runs and turns into a tick or a cross when it settles, instead of a second toast.
 */
export const motionToast = Object.assign((t: MotionToastInput) => add(t), {
  success: (title: string, description?: string) => add({ title, description, tone: "success" }),
  error: (title: string, description?: string) => add({ title, description, tone: "error" }),
  update,
  dismiss,
  promise<T>(p: Promise<T>, m: { loading: string; success: string | ((v: T) => string); error: string | ((e: unknown) => string) }) {
    const id = add({ title: m.loading, tone: "loading" });
    p.then(
      (v) => update(id, { title: typeof m.success === "function" ? m.success(v) : m.success, tone: "success" }),
      (e: unknown) => update(id, { title: typeof m.error === "function" ? m.error(e) : m.error, tone: "error" }),
    );
    return p;
  },
});

function ToneIcon({ tone }: { tone: ToastTone }) {
  if (tone === "loading") return <span className="mt-spin" aria-hidden />;
  const d = tone === "success" ? "M5 12.5 10 17 19 7" : tone === "error" ? "M7 7l10 10M17 7 7 17" : tone === "warning" ? "M12 8v5M12 16.5v.5" : "M12 11v5M12 7.5v.5";
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="mt-icon" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} pathLength={1} />
    </svg>
  );
}

function ToastCard({ t, index, offset, expanded, onHeight }: { t: Item; index: number; offset: number; expanded: boolean; onHeight: (id: number, h: number) => void }) {
  const el = React.useRef<HTMLLIElement>(null);
  const drag = React.useRef<{ x: number; t: number; dx: number; v: number; pointer: number } | null>(null);
  const tone = t.tone ?? "default";
  const duration = tone === "loading" ? 0 : (t.duration ?? (t.action ? 6000 : 4000));

  React.useEffect(() => {
    const node = el.current;
    if (!node) return;
    const ro = new ResizeObserver(() => onHeight(t.id, node.offsetHeight));
    ro.observe(node);
    return () => ro.disconnect();
  }, [t.id, onHeight]);

  const throwAway = (from: number, v: number) => {
    const node = el.current;
    if (!node) return remove(t.id);
    const to = (from >= 0 ? 1 : -1) * (node.offsetWidth + 40);
    spring(from, to, (x) => node.style.setProperty("--dx", `${x}px`), { ...springs.firm, velocity: v * 1000 }).done.then(() => remove(t.id));
  };

  return (
    <li
      ref={el}
      className="mt-toast"
      data-tone={tone}
      data-leaving={t.leaving || undefined}
      role={tone === "error" ? "alert" : "status"}
      style={{ "--i": index, "--offset": `${offset}px`, zIndex: 100 - index } as React.CSSProperties}
      data-front={index === 0 || undefined}
      aria-hidden={!expanded && index > 2 ? true : undefined}
      onAnimationEnd={(e) => e.animationName === "mt-out" && remove(t.id)}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        drag.current = { x: e.clientX, t: performance.now(), dx: 0, v: 0, pointer: e.pointerId };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.dragging = "";
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.pointer !== e.pointerId) return;
        const now = performance.now();
        const dx = e.clientX - d.x;
        d.v = (dx - d.dx) / Math.max(1, now - d.t);
        d.t = now;
        d.dx = dx;
        // Pulling left meets resistance; right moves freely.
        e.currentTarget.style.setProperty("--dx", `${dx < 0 ? dx / 3 : dx}px`);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        delete e.currentTarget.dataset.dragging;
        if (!d) return;
        const node = e.currentTarget;
        if (d.dx > 90 || d.v > 0.55) {
          haptic(8);
          throwAway(d.dx, Math.max(d.v, 0.4));
        } else spring(d.dx < 0 ? d.dx / 3 : d.dx, 0, (x) => node.style.setProperty("--dx", `${x}px`), { ...springs.snappy, velocity: d.v * 1000 });
      }}
      onPointerCancel={(e) => {
        drag.current = null;
        delete e.currentTarget.dataset.dragging;
        e.currentTarget.style.setProperty("--dx", "0px");
      }}
    >
      <span className="mt-badge" key={`${tone}-${t.rev}`}>
        {t.icon ?? <ToneIcon tone={tone} />}
      </span>
      <div className="mt-text">
        <p className="mt-title">{t.title}</p>
        {t.description && <p className="mt-desc">{t.description}</p>}
      </div>
      {t.action && (
        <button
          type="button"
          className="mt-action"
          onClick={() => {
            t.action?.onClick();
            dismiss(t.id);
          }}
        >
          {t.action.label}
        </button>
      )}
      <button type="button" className="mt-close" aria-label="ปิดการแจ้งเตือน" onClick={() => dismiss(t.id)}>
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
      {duration > 0 && !t.leaving && (
        <span
          key={`timer-${t.rev}`}
          className="mt-timer"
          aria-hidden
          style={{ animationDuration: `${duration}ms` }}
          onAnimationEnd={(e) => {
            e.stopPropagation();
            dismiss(t.id);
          }}
        />
      )}
    </li>
  );
}

/**
 * Put `<MotionToaster />` once near the root. Toasts stack like cards (the newest in front, two peeking behind),
 * spread out when hovered or focused, and pause their countdown while you look. Swipe one right to throw it away:
 * a quick flick is enough, a slow drag has to go past the middle, and a short one springs back.
 */
export function MotionToaster({ className }: { className?: string }) {
  const list = React.useSyncExternalStore(subscribe, snapshot, () => empty);
  const [expanded, setExpanded] = React.useState(false);
  const [heights, setHeights] = React.useState<Record<number, number>>({});
  const onHeight = React.useCallback((id: number, h: number) => setHeights((hs) => (hs[id] === h ? hs : { ...hs, [id]: h })), []);
  const mounted = React.useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return null;
  const newestFirst = [...list].reverse();
  const front = newestFirst[0];
  const sizes = newestFirst.map((t) => (heights[t.id] ?? 64) + 8);
  const offsets = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0));
  const acc = sizes.reduce((a, b) => a + b, 0);
  return createPortal(
    <section aria-label="การแจ้งเตือน" className={cn("mt-region", className)}>
      <ol
        className="mt-stack"
        data-expanded={expanded || undefined}
        style={{ "--front-h": `${front ? (heights[front.id] ?? 64) : 0}px`, "--all-h": `${acc}px` } as React.CSSProperties}
        onPointerEnter={() => setExpanded(true)}
        onPointerLeave={() => setExpanded(false)}
        onFocus={() => setExpanded(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setExpanded(false)}
      >
        {newestFirst.map((t, i) => (
          <ToastCard key={t.id} t={t} index={i} offset={offsets[i] ?? 0} expanded={expanded} onHeight={onHeight} />
        ))}
      </ol>
    </section>,
    document.body,
  );
}
