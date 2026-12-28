"use client";
import * as React from "react";
import { buttonClass, type buttonSizes, type buttonVariants } from "@/components/ui/button-styles";
import { RollingNumber } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { haptic, reducedMotion, springs } from "./physics";
import { ArrowRightIcon, BinIcon, TickIcon, assignRef, replay, useSprings, useTimers } from "./shared";
import "./advanced-buttons.css";

type NativeButton = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children">;

/* ---------- Hold to confirm ---------- */
export interface HoldConfirmButtonProps extends NativeButton {
  onConfirm: () => void;
  children: React.ReactNode;
  /** Icon inside the progress ring, e.g. <BinIcon />. */
  icon?: React.ReactNode;
  /** How long to hold, in ms. */
  holdMs?: number;
  doneLabel?: React.ReactNode;
  /** Read by screen readers and shown as the title, so people know to keep holding. */
  hint?: string;
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
}

/**
 * กดค้างเพื่อยืนยัน: while held, the button sinks under the pressure, the ring around the icon fills and the fill
 * sweeps across, with a small tap at each third. Let go early and it springs back with a wobble; hold to the end and
 * it releases with a burst and a tick. Space or Enter held down works the same.
 */
export const HoldConfirmButton = React.forwardRef<HTMLButtonElement, HoldConfirmButtonProps>(
  ({ onConfirm, children, icon, holdMs = 1400, doneLabel = "ยืนยันแล้ว", hint = "กดค้างไว้จนวงเต็มเพื่อยืนยัน", variant = "destructive", size = "lg", className, disabled, ...props }, forwarded) => {
    const hintId = React.useId();
    const [done, setDone] = React.useState(false);
    const el = React.useRef<HTMLButtonElement | null>(null);
    const phase = React.useRef<"idle" | "holding" | "done">("idle");
    const progress = React.useRef(0);
    const frame = React.useRef(0);
    const springs$ = useSprings();
    const later = useTimers();
    React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const paint = (p: number) => {
      progress.current = p;
      const b = el.current;
      if (!b) return;
      b.style.setProperty("--ab-hold", String(Math.max(0, p)));
      // Pressing harder: the button sinks a little as the hold builds up, with a faint tremble near the end.
      const tremble = p > 0.75 && !reducedMotion() ? Math.sin(performance.now() / 22) * (p - 0.75) * 2 : 0;
      b.style.scale = String(1 - 0.05 * p);
      b.style.translate = `${tremble}px 0`;
    };

    const start = () => {
      if (disabled || phase.current !== "idle") return;
      phase.current = "holding";
      springs$.run("p", progress.current, progress.current, () => {}, {}); // stops a running release
      const from = progress.current;
      const t0 = performance.now() - from * holdMs;
      let ticks = Math.floor(from * 3);
      const step = (now: number) => {
        if (phase.current !== "holding") return;
        const p = Math.min(1, (now - t0) / holdMs);
        if (Math.floor(p * 3) > ticks && p < 1) {
          ticks = Math.floor(p * 3);
          haptic(6);
        }
        paint(p);
        if (p < 1) {
          frame.current = requestAnimationFrame(step);
          return;
        }
        phase.current = "done";
        setDone(true);
        haptic(28);
        replay(el.current, "data-burst");
        const b = el.current;
        if (b) {
          b.style.translate = "";
          springs$.run("s", 0.95, 1, (s) => (b.style.scale = String(s)), { ...springs.bouncy, velocity: 4 });
        }
        onConfirm();
        later("reset", () => {
          phase.current = "idle";
          setDone(false);
          springs$.run("p", 1, 0, paint, springs.firm);
        }, 1600);
      };
      frame.current = requestAnimationFrame(step);
    };

    const release = () => {
      if (phase.current !== "holding") return;
      cancelAnimationFrame(frame.current);
      phase.current = "idle";
      // Drains back and the button rebounds past its rest size before settling.
      springs$.run("p", progress.current, 0, paint, { stiffness: 300, damping: 14, velocity: -2 });
    };

    return (
      <button
        ref={(node) => {
          el.current = node;
          assignRef(forwarded, node);
        }}
        type="button"
        disabled={disabled}
        aria-describedby={hintId}
        title={hint}
        data-done={done || undefined}
        className={buttonClass(variant, size, cn("ab ab-hold", className))}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          start();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") release();
        }}
        onBlur={release}
        onContextMenu={(e) => e.preventDefault()}
        {...props}
      >
        <span aria-hidden className="ab-hold-fill" />
        <span aria-hidden className="ab-hold-badge">
          <svg viewBox="0 0 24 24" className="ab-hold-ring">
            <circle cx="12" cy="12" r="10.5" className="ab-ring-track" />
            <circle cx="12" cy="12" r="10.5" pathLength={100} className="ab-ring-bar" />
          </svg>
          <span className="ab-hold-icon">{done ? <TickIcon className="size-3.5" /> : icon ?? <BinIcon className="size-3.5" />}</span>
        </span>
        <span className="ab-labels">
          <span data-on={done ? "false" : "true"} aria-hidden={done || undefined}>{children}</span>
          <span data-on={done ? "true" : "false"} aria-hidden={!done || undefined}>{doneLabel}</span>
        </span>
        <span id={hintId} className="sr-only">{hint}</span>
        <span role="status" className="sr-only">{done ? doneLabel : ""}</span>
      </button>
    );
  },
);
HoldConfirmButton.displayName = "HoldConfirmButton";

/* ---------- Slide to confirm ---------- */
export interface SlideToConfirmProps {
  onConfirm: () => void;
  /** What sliding does, shown in the track, e.g. "เลื่อนเพื่อส่งข้อสอบ". */
  children: React.ReactNode;
  doneLabel?: React.ReactNode;
  /** Share of the track (0..1) past which letting go confirms. */
  threshold?: number;
  /** Slide back and allow again after this long; 0 stays confirmed. */
  resetMs?: number;
  disabled?: boolean;
  className?: string;
  /** Accessible name for the knob. */
  "aria-label"?: string;
}

/**
 * เลื่อนเพื่อยืนยัน: a knob with weight. It follows the finger, stretches a little past the end, and on letting go
 * either glides home to confirm (a flick counts) or springs back with the speed it was let go at. Keyboard: the knob
 * is a slider; arrow keys move it and reaching the end confirms.
 */
export function SlideToConfirm({ onConfirm, children, doneLabel = "ยืนยันแล้ว", threshold = 0.8, resetMs = 0, disabled, className, ...rest }: SlideToConfirmProps) {
  const track = React.useRef<HTMLDivElement>(null);
  const knob = React.useRef<HTMLDivElement>(null);
  const x = React.useRef(0);
  const drag = React.useRef<{ start: number; samples: { t: number; x: number }[] } | null>(null);
  const [done, setDone] = React.useState(false);
  const [value, setValue] = React.useState(0);
  const springs$ = useSprings();
  const later = useTimers();

  const max = () => {
    const t = track.current;
    const k = knob.current;
    return t && k ? Math.max(1, t.clientWidth - k.offsetWidth - 8) : 1;
  };
  const paint = (px: number) => {
    x.current = px;
    const t = track.current;
    if (!t) return;
    const m = max();
    t.style.setProperty("--ab-x", `${px}px`);
    t.style.setProperty("--ab-p", String(Math.max(0, Math.min(1, px / m))));
  };
  const settleValue = () => setValue(Math.round(Math.max(0, Math.min(1, x.current / max())) * 100));

  const confirm = async (velocity = 0) => {
    const m = max();
    await springs$.run("x", x.current, m, paint, { ...springs.snappy, velocity });
    setDone(true);
    setValue(100);
    haptic(24);
    onConfirm();
    if (resetMs > 0) {
      later("reset", async () => {
        setDone(false);
        await springs$.run("x", x.current, 0, paint, springs.snappy);
        setValue(0);
      }, resetMs);
    }
  };
  const back = async (velocity = 0) => {
    await springs$.run("x", x.current, 0, paint, { stiffness: 420, damping: 18, velocity });
    setValue(0);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || done || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    springs$.run("x", x.current, x.current, () => {}, {});
    drag.current = { start: e.clientX - x.current, samples: [{ t: performance.now(), x: x.current }] };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const m = max();
    let px = e.clientX - d.start;
    // Rubber band: past either end it gives a little, with growing resistance.
    if (px < 0) px = -Math.sqrt(-px) * 2;
    if (px > m) px = m + Math.sqrt(px - m) * 2;
    paint(px);
    d.samples.push({ t: performance.now(), x: px });
    if (d.samples.length > 6) d.samples.shift();
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const v = first && last && last.t > first.t ? ((last.x - first.x) / (last.t - first.t)) * 1000 : 0;
    const projected = (x.current + v * 0.12) / max();
    if (projected >= threshold) confirm(v);
    else back(v);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || done) return;
    const m = max();
    const stepPx = m / 10;
    let to: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") to = x.current + stepPx;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = x.current - stepPx;
    if (e.key === "Home") to = 0;
    if (e.key === "End") to = m;
    if (to === null) return;
    e.preventDefault();
    const target = Math.max(0, Math.min(m, to));
    if (target >= m - 0.5) {
      confirm();
      return;
    }
    springs$.run("x", x.current, target, paint, springs.snappy).then(settleValue);
  };

  return (
    <div ref={track} className={cn("ab-slide", className)} data-done={done || undefined} data-disabled={disabled || undefined}>
      <span aria-hidden className="ab-slide-fill" />
      <span aria-hidden className="ab-slide-label">
        <span className="ab-shimmer">{children}</span>
      </span>
      <span aria-hidden className="ab-slide-done">
        <TickIcon className="size-4" />
        {doneLabel}
      </span>
      <div
        ref={knob}
        role="slider"
        tabIndex={disabled || done ? -1 : 0}
        aria-label={rest["aria-label"] ?? (typeof children === "string" ? children : "เลื่อนไปทางขวาเพื่อยืนยัน")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={done ? String(doneLabel) : `${value}%`}
        aria-disabled={disabled || done || undefined}
        className="ab-slide-knob"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        {done ? <TickIcon className="size-5" /> : <ArrowRightIcon className="size-5" />}
      </div>
      <span role="status" className="sr-only">{done ? doneLabel : ""}</span>
    </div>
  );
}

/* ---------- Delete with undo ---------- */
export interface DeleteUndoButtonProps extends NativeButton {
  /** Called once the undo window has passed (or the button leaves the page during it). */
  onDelete: () => void;
  onUndo?: () => void;
  /** True while the undo window is open, so the page can grey the item out. */
  onPendingChange?: (pending: boolean) => void;
  children: React.ReactNode;
  undoMs?: number;
  undoLabel?: React.ReactNode;
  deletedLabel?: React.ReactNode;
  size?: keyof typeof buttonSizes;
}

/**
 * ลบแบบเลิกทำได้: the lid lifts, the sheet drops into the bin and the lid slams (the button takes the knock), then the
 * button becomes "เลิกทำ" with a countdown that drains away. Nothing is deleted until the countdown ends; pressing
 * เลิกทำ pops the sheet back out. A safer replacement for "are you sure?" pop-ups.
 */
export function DeleteUndoButton({ onDelete, onUndo, onPendingChange, children, undoMs = 5000, undoLabel = "เลิกทำ", deletedLabel = "ลบแล้ว", size = "lg", className, disabled, ...props }: DeleteUndoButtonProps) {
  const [phase, setPhase] = React.useState<"idle" | "tossing" | "pending" | "restoring" | "deleted">("idle");
  const [left, setLeft] = React.useState(Math.ceil(undoMs / 1000));
  const ref = React.useRef<HTMLButtonElement>(null);
  const bar = React.useRef<HTMLSpanElement>(null);
  const frame = React.useRef(0);
  const pending = React.useRef(false);
  const commit = React.useRef(onDelete);
  React.useEffect(() => {
    commit.current = onDelete;
  });
  const springs$ = useSprings();
  const later = useTimers();

  // Leaving the page during the undo window keeps the delete, like closing the mail app after "send".
  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      if (pending.current) commit.current();
    },
    [],
  );

  const setPending = (v: boolean) => {
    pending.current = v;
    onPendingChange?.(v);
  };

  const startCountdown = () => {
    setPhase("pending");
    const t0 = performance.now();
    const step = (now: number) => {
      const remaining = Math.max(0, undoMs - (now - t0));
      bar.current?.style.setProperty("--ab-left", String(remaining / undoMs));
      setLeft(Math.ceil(remaining / 1000));
      if (remaining > 0) {
        frame.current = requestAnimationFrame(step);
        return;
      }
      setPending(false);
      setPhase("deleted");
      commit.current();
    };
    frame.current = requestAnimationFrame(step);
  };

  const press = () => {
    const el = ref.current;
    if (!el || disabled) return;
    if (phase === "idle") {
      setPhase("tossing");
      setPending(true);
      later("slam", () => {
        haptic(18);
        springs$.run("y", 0, 0, (y) => (el.style.translate = `0 ${y}px`), { ...springs.bouncy, velocity: 160 });
      }, 560);
      later("undo", () => startCountdown(), 820);
    } else if (phase === "pending") {
      cancelAnimationFrame(frame.current);
      setPending(false);
      setPhase("restoring");
      onUndo?.();
      later("restored", () => setPhase("idle"), 650);
    }
  };

  const showUndo = phase === "pending";
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || phase === "deleted"}
      data-phase={phase}
      className={buttonClass(showUndo ? "outline" : "destructive", size, cn("ab ab-delete", className))}
      onClick={press}
      {...props}
    >
      <BinIcon className="ab-bin size-5" />
      <span className="ab-labels">
        <span data-on={phase === "idle" || phase === "tossing" || phase === "restoring" ? "true" : "false"}>{children}</span>
        <span data-on={showUndo ? "true" : "false"} aria-hidden={!showUndo || undefined}>
          {undoLabel} <RollingNumber value={left} className="min-w-[1ch]" />
        </span>
        <span data-on={phase === "deleted" ? "true" : "false"} aria-hidden={phase !== "deleted" || undefined}>{deletedLabel}</span>
      </span>
      <span ref={bar} aria-hidden className="ab-countdown" />
      <span role="status" className="sr-only">
        {showUndo ? `ลบแล้ว กด${typeof undoLabel === "string" ? undoLabel : "เลิกทำ"}ได้ภายใน ${Math.ceil(undoMs / 1000)} วินาที` : phase === "deleted" ? deletedLabel : ""}
      </span>
    </button>
  );
}
