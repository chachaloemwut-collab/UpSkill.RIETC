"use client";
import * as React from "react";
import { springGroup } from "./physics";

/** One spring group per component, stopped on unmount. */
export function useSprings() {
  const [group] = React.useState(springGroup);
  React.useEffect(() => () => group.stopAll(), [group]);
  return group;
}

/** Named timeouts that are cleared on unmount (and when the same name is scheduled again). */
export function useTimers() {
  const [timers] = React.useState(() => new Map<string, ReturnType<typeof setTimeout>>());
  React.useEffect(() => () => timers.forEach((t) => clearTimeout(t)), [timers]);
  return React.useCallback(
    (name: string, fn: () => void, ms: number) => {
      clearTimeout(timers.get(name));
      timers.set(name, setTimeout(fn, ms));
    },
    [timers],
  );
}

/** Controlled when `value` is given, otherwise keeps its own state. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void) {
  const [inner, setInner] = React.useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = (v: T) => {
    if (!controlled) setInner(v);
    onChange?.(v);
  };
  return [current, set] as const;
}

/** Hands a DOM node to a forwarded ref of either kind. */
export function assignRef<T>(ref: React.Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as React.RefObject<T | null>).current = node;
}

/** Restarts a CSS animation on `el` by toggling a data attribute. */
export function replay(el: Element | null | undefined, attr: string) {
  if (!el) return;
  el.removeAttribute(attr);
  el.getBoundingClientRect(); // restart point for the animation
  el.setAttribute(attr, "");
}

const sw = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Bin with a lid and a sheet of paper, so the delete story can play: lid opens, sheet drops in, lid shuts. */
export function BinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <g className="ab-bin-sheet">
        <path d="M9.5 2.5h5v6h-5z" fill="currentColor" fillOpacity={0.2} />
      </g>
      <g className="ab-bin-lid">
        <path d="M4 7h16" />
        <path d="M10 7V5.5h4V7" />
      </g>
      <path className="ab-bin-can" d="M6 7l1 13h10l1-13M10 11v5M14 11v5" />
    </svg>
  );
}

/** Tray with an arrow that drops into it; the arrow turns into a tick when done. */
export function TrayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <g className="ab-tray-arrow">
        <path d="M12 3v11M7.5 9.5 12 14l4.5-4.5" />
      </g>
      <path className="ab-tray-tick" d="m8 11 3 3 5-6" pathLength={1} />
      <path className="ab-tray-base" d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}

export function TickIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw} strokeWidth={2.4}>
      <path className="ab-tick" d="M20 6 9 17l-5-5" pathLength={1} />
    </svg>
  );
}

export function CrossIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw} strokeWidth={2.4}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function HeartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.9 3.9 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.4 0 5.7 3.4 4.5 6.7-1.7 4.7-9.2 9.3-9.2 9.3z" />
    </svg>
  );
}

export function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function BookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v16H5.5A1.5 1.5 0 0 0 4 20.5zM4 20.5A1.5 1.5 0 0 0 5.5 22H20M9 7h7" />
    </svg>
  );
}

export function ShareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
    </svg>
  );
}

export function MinusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <path d="M5 12h14" />
    </svg>
  );
}

export function PlusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...sw}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
