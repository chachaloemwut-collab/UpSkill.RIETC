"use client";
import * as React from "react";
import { buttonClass, type buttonSizes } from "@/components/ui/button-styles";
import { RollingNumber, bump, flyTo } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { haptic, shakeX, springs } from "./physics";
import { BookIcon, CrossIcon, HeartIcon, MinusIcon, PlusIcon, ShareIcon, TickIcon, replay, useControllable, useSprings, useTimers } from "./shared";
import "./advanced-buttons.css";

type NativeButton = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children" | "value" | "defaultValue">;

/* ---------- Favorite ---------- */
export interface FavoriteButtonProps extends NativeButton {
  liked?: boolean;
  defaultLiked?: boolean;
  onLikedChange?: (liked: boolean) => void;
  /** Number shown beside the heart. Uncontrolled buttons add or remove one themselves. */
  count?: number;
  /** Accessible name, e.g. "ถูกใจคอร์สนี้". */
  label?: string;
  size?: keyof typeof buttonSizes;
}

/**
 * ถูกใจ: the heart is squeezed and springs out full, a ring and sparks burst around it and the count rolls up.
 * Taking the like back deflates the heart.
 */
export function FavoriteButton({ liked, defaultLiked = false, onLikedChange, count, label = "ถูกใจ", size = "lg", className, ...props }: FavoriteButtonProps) {
  const [on, setOn] = useControllable(liked, defaultLiked, onLikedChange);
  const controlled = liked !== undefined;
  const heart = React.useRef<HTMLSpanElement>(null);
  const burst = React.useRef<HTMLSpanElement>(null);
  const springs$ = useSprings();
  const shown = count === undefined ? undefined : count + (controlled ? 0 : Number(on) - Number(defaultLiked));

  const toggle = () => {
    const next = !on;
    setOn(next);
    const h = heart.current;
    if (!h) return;
    if (next) {
      haptic(12);
      replay(burst.current, "data-burst");
      springs$.run("s", 0.45, 1, (s) => (h.style.scale = String(s)), { ...springs.bouncy, velocity: 6 });
    } else {
      springs$.run("s", 1, 1, (s) => (h.style.scale = String(s)), { ...springs.snappy, velocity: -4 });
    }
  };

  return (
    <button type="button" aria-pressed={on} aria-label={shown === undefined ? label : `${label} ${shown}`} data-on={on || undefined} className={buttonClass("outline", size, cn("ab ab-fav rounded-full", className))} onClick={toggle} {...props}>
      <span className="ab-fav-heart" ref={heart}>
        <HeartIcon className="size-5" />
        <span ref={burst} aria-hidden className="ab-fav-burst">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ "--a": `${i * 45}deg` } as React.CSSProperties} />
          ))}
        </span>
      </span>
      {shown !== undefined && <RollingNumber value={shown} className="text-sm" />}
    </button>
  );
}

/* ---------- Notify bell ---------- */
export interface NotifyBellButtonProps extends NativeButton {
  subscribed?: boolean;
  defaultSubscribed?: boolean;
  onSubscribedChange?: (subscribed: boolean) => void;
  offLabel?: React.ReactNode;
  onLabel?: React.ReactNode;
  size?: keyof typeof buttonSizes;
}

/**
 * รับการแจ้งเตือน: the bell is a heavy pendulum. Turning it on kicks it into a swing that dies away, the clapper
 * lags behind it and sound waves ripple out. Turning it off draws a line through the bell as it comes to rest.
 */
export function NotifyBellButton({ subscribed, defaultSubscribed = false, onSubscribedChange, offLabel = "รับการแจ้งเตือน", onLabel = "ติดตามอยู่", size = "lg", className, ...props }: NotifyBellButtonProps) {
  const [on, setOn] = useControllable(subscribed, defaultSubscribed, onSubscribedChange);
  const bell = React.useRef<SVGGElement>(null);
  const clapper = React.useRef<SVGGElement>(null);
  const waves = React.useRef<SVGSVGElement>(null);
  const springs$ = useSprings();

  const swing = (velocity: number, opts = springs.swing) => {
    springs$.run("a", 0, 0, (a) => {
      bell.current?.setAttribute("transform", `rotate(${a} 12 3)`);
      // The clapper hangs loose, so it swings the other way and further.
      clapper.current?.setAttribute("transform", `rotate(${-a * 1.5} 12 3)`);
    }, { ...opts, velocity });
  };

  const toggle = () => {
    const next = !on;
    setOn(next);
    if (next) {
      haptic(16);
      replay(waves.current, "data-ring");
      swing(280);
    } else {
      replay(waves.current, "data-mute");
      swing(-160, { stiffness: 260, damping: 16, mass: 1 });
    }
  };

  return (
    <button type="button" aria-pressed={on} data-on={on || undefined} className={buttonClass(on ? "default" : "outline", size, cn("ab ab-bell", className))} onClick={toggle} {...props}>
      <svg ref={waves} viewBox="0 0 24 24" aria-hidden className="ab-bell-icon size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <g ref={bell}>
          <path className="ab-bell-body" d="M6 16V10.5a6 6 0 0 1 12 0V16l1.5 2h-15z" />
          <path d="M12 3v1.5" />
          <g ref={clapper}>
            <path d="M10 20.5a2 2 0 0 0 4 0" />
          </g>
        </g>
        <path className="ab-bell-wave l" d="M3.5 7.5a8 8 0 0 0-1 4" />
        <path className="ab-bell-wave r" d="M20.5 7.5a8 8 0 0 1 1 4" />
        <path className="ab-bell-slash" d="M4 3l16 18" pathLength={1} />
      </svg>
      <span className="ab-labels">
        <span data-on={on ? "false" : "true"} aria-hidden={on || undefined}>{offLabel}</span>
        <span data-on={on ? "true" : "false"} aria-hidden={!on || undefined}>{onLabel}</span>
      </span>
    </button>
  );
}

/* ---------- Add and fly to a target ---------- */
export interface EnrollFlyButtonProps extends NativeButton {
  /** Does the adding. Throw to show that it failed. */
  onAdd: () => unknown | Promise<unknown>;
  /** Where the book flies to, e.g. the "รายการเรียนของฉัน" icon in the top bar. */
  target?: () => Element | null;
  added?: boolean;
  defaultAdded?: boolean;
  children?: React.ReactNode;
  addedLabel?: React.ReactNode;
  size?: keyof typeof buttonSizes;
}

/**
 * เพิ่มในรายการเรียน: a book lifts off the button, arcs across the screen into the target (which catches it with a
 * bump), and the button settles as "อยู่ในรายการเรียนแล้ว". Without a target the book hops and lands back.
 */
export function EnrollFlyButton({ onAdd, target, added, defaultAdded = false, children = "เพิ่มในรายการเรียน", addedLabel = "อยู่ในรายการเรียนแล้ว", size = "lg", className, disabled, ...props }: EnrollFlyButtonProps) {
  const [isAdded, setAdded] = useControllable(added, defaultAdded);
  const [busy, setBusy] = React.useState(false);
  const ref = React.useRef<HTMLButtonElement>(null);
  const token = React.useRef<HTMLSpanElement>(null);
  const springs$ = useSprings();

  const add = async () => {
    const el = ref.current;
    if (!el || busy || isAdded || disabled) return;
    setBusy(true);
    try {
      await onAdd();
    } catch {
      setBusy(false);
      haptic(30);
      await shakeX(el);
      return;
    }
    const to = target?.();
    const t = token.current;
    if (t && to) {
      await flyTo(t, to, { duration: 800 });
      bump(to, 1.3);
    } else if (t) {
      await springs$.run("y", 0, 0, (y) => (t.style.translate = `0 ${y}px`), { ...springs.bouncy, velocity: -260 });
    }
    haptic(12);
    setAdded(true);
    setBusy(false);
    springs$.run("s", 1, 1, (s) => (el.style.scale = String(s)), { ...springs.bouncy, velocity: 2.5 });
  };

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      aria-disabled={isAdded || busy || undefined}
      data-on={isAdded || undefined}
      className={buttonClass(isAdded ? "secondary" : "default", size, cn("ab ab-enroll", className))}
      onClick={add}
      {...props}
    >
      <span ref={token} aria-hidden className="ab-enroll-token">
        {isAdded ? <TickIcon className="size-4" /> : <BookIcon className="size-4" />}
      </span>
      <span className="ab-labels">
        <span data-on={isAdded ? "false" : "true"} aria-hidden={isAdded || undefined}>{children}</span>
        <span data-on={isAdded ? "true" : "false"} aria-hidden={!isAdded || undefined}>{addedLabel}</span>
      </span>
      <span role="status" className="sr-only">{isAdded ? addedLabel : ""}</span>
    </button>
  );
}

/* ---------- Share that splits into choices ---------- */
export interface ShareOption {
  key: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
}
export interface ShareSplitButtonProps {
  options: ShareOption[];
  children?: React.ReactNode;
  className?: string;
}

/**
 * แชร์: the button pinches into a circle and buds off a round button for each choice; while they separate they
 * stretch apart like drops of liquid. Choosing one, pressing the circle again, Esc or tapping elsewhere folds them
 * back in. Arrow keys move between the choices.
 */
export function ShareSplitButton({ options, children = "แชร์", className }: ShareSplitButtonProps) {
  const [open, setOpen] = React.useState(false);
  const goo = React.useId().replace(/:/g, "");
  const wrap = React.useRef<HTMLDivElement>(null);
  const main = React.useRef<HTMLButtonElement>(null);
  const blob = React.useRef<HTMLSpanElement>(null);
  const width = React.useRef(0);
  const springs$ = useSprings();
  const later = useTimers();

  const setWidth = (w: number) => {
    width.current = w;
    if (main.current) main.current.style.width = `${w}px`;
    if (blob.current) blob.current.style.width = `${w}px`;
  };

  const toggle = (next: boolean, focusMain = false) => {
    const m = main.current;
    if (!m) return;
    const h = m.offsetHeight;
    const w = wrap.current;
    w?.setAttribute("data-anim", "");
    later("anim", () => {
      if (!w?.hasAttribute("data-open")) w?.removeAttribute("data-anim");
    }, 700);
    if (next) {
      m.style.width = "";
      const natural = m.offsetWidth;
      wrap.current?.style.setProperty("--ab-natural", `${natural}px`);
      setWidth(natural);
      springs$.run("w", natural, h, setWidth, springs.snappy);
      haptic(10);
      later("focus", () => wrap.current?.querySelector<HTMLButtonElement>(".ab-share-opt")?.focus(), 160);
    } else {
      const natural = parseFloat(wrap.current?.style.getPropertyValue("--ab-natural") || "0") || h;
      springs$.run("w", width.current || h, natural, setWidth, springs.snappy).then(() => {
        if (main.current) main.current.style.width = "";
        if (blob.current) blob.current.style.width = "";
      });
      if (focusMain) m.focus();
    }
    setOpen(next);
  };

  React.useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) toggle(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  });

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      toggle(false, true);
      return;
    }
    if (!open || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    const items = Array.from(wrap.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length];
    e.preventDefault();
    next?.focus();
  };

  return (
    <div ref={wrap} className={cn("ab-share", className)} data-open={open || undefined} onKeyDown={onKeyDown}>
      <svg aria-hidden className="ab-share-defs">
        <filter id={goo}>
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
      </svg>
      <span aria-hidden className="ab-share-blobs" style={{ filter: `url(#${goo})` }}>
        <span ref={blob} className="ab-share-blob" />
        {options.map((o, i) => (
          <span key={o.key} className="ab-share-blob ab-share-bud" style={{ "--i": i + 1 } as React.CSSProperties} />
        ))}
      </span>
      <button ref={main} type="button" aria-expanded={open} aria-label={open ? "ปิดตัวเลือกแชร์" : undefined} className={buttonClass("default", "lg", "ab ab-share-main")} onClick={() => toggle(!open, true)}>
        <span className="ab-share-icon">{open ? <CrossIcon className="size-5" /> : <ShareIcon className="size-5" />}</span>
        <span className="ab-share-text">{children}</span>
      </button>
      {options.map((o, i) => (
        <button
          key={o.key}
          type="button"
          tabIndex={open ? 0 : -1}
          aria-hidden={!open || undefined}
          aria-label={o.label}
          title={o.label}
          className="ab-share-opt"
          style={{ "--i": i + 1 } as React.CSSProperties}
          onClick={() => {
            o.onSelect();
            toggle(false, true);
          }}
        >
          {o.icon}
        </button>
      ))}
    </div>
  );
}

/* ---------- Stepper ---------- */
export interface QuantityStepperProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name for the whole control, e.g. "จำนวนที่นั่ง". */
  label: string;
  className?: string;
}

/**
 * จำนวน: the number rolls up or down like a counter. Holding + or − repeats and speeds up. Pushing past the limit
 * makes the whole control give a little in that direction and spring back, so the limit is felt, not just shown.
 */
export function QuantityStepper({ value, defaultValue = 1, onValueChange, min = 0, max = 99, step = 1, label, className }: QuantityStepperProps) {
  const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  const latest = React.useRef(current);
  React.useEffect(() => {
    latest.current = current;
  });
  const box = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const springs$ = useSprings();
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const nudge = (dir: 1 | -1) => {
    const next = latest.current + dir * step;
    if (next < min || next > max) {
      haptic(20);
      const b = box.current;
      if (b) springs$.run("x", 0, 0, (x) => (b.style.translate = `${x}px 0`), { stiffness: 600, damping: 14, velocity: dir * 260 });
      return false;
    }
    latest.current = next;
    setCurrent(next);
    haptic(4);
    return true;
  };

  const hold = (dir: 1 | -1) => {
    clearTimeout(timer.current);
    if (!nudge(dir)) return;
    let delay = 380;
    const again = () => {
      if (!nudge(dir)) return;
      delay = Math.max(45, delay * 0.8);
      timer.current = setTimeout(again, delay);
    };
    timer.current = setTimeout(again, delay);
  };
  const stop = () => clearTimeout(timer.current);

  return (
    <div ref={box} role="group" aria-label={label} className={cn("ab-stepper", className)}>
      <StepButton label={`ลด${label}`} atLimit={current <= min} onHold={() => hold(-1)} onStep={() => nudge(-1)} onStop={stop}>
        <MinusIcon className="size-4" />
      </StepButton>
      <output aria-live="polite" className="ab-step-value">
        <RollingNumber value={current} />
      </output>
      <StepButton label={`เพิ่ม${label}`} atLimit={current >= max} onHold={() => hold(1)} onStep={() => nudge(1)} onStop={stop}>
        <PlusIcon className="size-4" />
      </StepButton>
    </div>
  );
}

function StepButton({ label, atLimit, onHold, onStep, onStop, children }: { label: string; atLimit: boolean; onHold: () => void; onStep: () => void; onStop: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={atLimit || undefined}
      className="ab-step-btn"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        onHold();
      }}
      onPointerUp={onStop}
      onPointerCancel={onStop}
      onLostPointerCapture={onStop}
      onKeyDown={(e) => {
        // Held keys repeat on their own, which gives the same speed-up as holding the button.
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onStep();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}
