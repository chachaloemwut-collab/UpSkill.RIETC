"use client";
import * as React from "react";
import { Check, Copy, X } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { CheckDrawIcon } from "@/components/ui/animated-icons";
import { confettiFrom, useShake } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import "./motion-buttons.css";

/*
 * Buttons that show what happened, not only that they were pressed:
 *   HoldConfirmButton  กดค้างเพื่อยืนยัน  for steps that are hard to undo; replaces a pop-up confirm
 *   CopyButton         คัดลอก           copies text and turns into "คัดลอกแล้ว" for a moment
 *   StatusButton       ปุ่มแสดงผล        runs an async action: working → done ✓ or failed (shakes)
 *   CelebrateButton    ปุ่มฉลอง          a small confetti burst once the action succeeds
 * Each one keeps its width while the label changes, so the layout never jumps.
 */

type BaseProps = Omit<ButtonProps, "onClick" | "children">;

function useTimer() {
  const id = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(id.current), []);
  return React.useCallback((fn: () => void, ms: number) => {
    clearTimeout(id.current);
    id.current = setTimeout(fn, ms);
  }, []);
}

/** Labels stacked in one grid cell: the button is as wide as the longest one, and only the active one shows. */
function Stack({ items, active }: { items: Record<string, React.ReactNode>; active: string }) {
  return (
    <span className="mb-stack">
      {Object.entries(items).map(([key, node]) => (
        <span key={key} data-on={key === active ? "true" : "false"} aria-hidden={key === active ? undefined : true}>
          {node}
        </span>
      ))}
    </span>
  );
}

/* ---------- Hold to confirm ---------- */
export interface HoldConfirmButtonProps extends BaseProps {
  onConfirm: () => void;
  children: React.ReactNode;
  /** How long to hold, in ms. */
  holdMs?: number;
  /** Shown briefly after the hold completes. */
  doneLabel?: React.ReactNode;
  /** Read by screen readers and shown as the title, so people know to keep holding. */
  hint?: string;
}

export const HoldConfirmButton = React.forwardRef<HTMLButtonElement, HoldConfirmButtonProps>(
  ({ onConfirm, children, holdMs = 1200, doneLabel = "ยืนยันแล้ว", hint = "กดค้างไว้จนแถบเต็มเพื่อยืนยัน", variant = "destructive", className, disabled, ...props }, ref) => {
    const hintId = React.useId();
    const [state, setState] = React.useState<"idle" | "holding" | "done">("idle");
    const phase = React.useRef<"idle" | "holding" | "done">("idle");
    const frame = React.useRef(0);
    const fill = React.useRef<HTMLSpanElement>(null);
    const later = useTimer();

    const go = (next: "idle" | "holding" | "done", progress?: number) => {
      phase.current = next;
      setState(next);
      if (progress !== undefined) fill.current?.style.setProperty("--mb-hold", String(progress));
    };
    // Letting go early (or leaving the button) cancels; after a completed hold, the bar stays full until reset.
    const stop = () => {
      if (phase.current !== "holding") return;
      cancelAnimationFrame(frame.current);
      go("idle", 0);
    };
    React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const start = () => {
      if (disabled || phase.current !== "idle") return;
      go("holding");
      const t0 = performance.now();
      const step = (now: number) => {
        if (phase.current !== "holding") return;
        const p = Math.min(1, (now - t0) / holdMs);
        fill.current?.style.setProperty("--mb-hold", String(p));
        if (p < 1) {
          frame.current = requestAnimationFrame(step);
          return;
        }
        go("done");
        navigator.vibrate?.(12);
        onConfirm();
        later(() => go("idle", 0), 1400);
      };
      frame.current = requestAnimationFrame(step);
    };

    return (
      <Button
        ref={ref}
        variant={variant}
        disabled={disabled}
        aria-describedby={hintId}
        title={hint}
        className={cn("mb mb-clip mb-hold", className)}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") stop();
        }}
        onBlur={stop}
        onContextMenu={(e) => e.preventDefault()}
        {...props}
      >
        <span ref={fill} aria-hidden className="mb-hold-fill" />
        <Stack items={{ idle: children, done: <><CheckDrawIcon play={state === "done" ? 1 : 0} className="size-4" />{doneLabel}</> }} active={state === "done" ? "done" : "idle"} />
        <span id={hintId} className="sr-only">{hint}</span>
      </Button>
    );
  },
);
HoldConfirmButton.displayName = "HoldConfirmButton";

/* ---------- Copy ---------- */
export interface CopyButtonProps extends BaseProps {
  /** The text to copy, or a function that returns it at click time. */
  text: string | (() => string);
  children?: React.ReactNode;
  copiedLabel?: React.ReactNode;
  failedLabel?: React.ReactNode;
  onCopied?: () => void;
}

export const CopyButton = React.forwardRef<HTMLButtonElement, CopyButtonProps>(
  ({ text, children = "คัดลอก", copiedLabel = "คัดลอกแล้ว", failedLabel = "คัดลอกไม่ได้", onCopied, variant = "outline", className, ...props }, ref) => {
    const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
    const later = useTimer();
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
        setState("copied");
        onCopied?.();
      } catch {
        setState("failed");
      }
      later(() => setState("idle"), 1800);
    };
    return (
      <Button ref={ref} variant={variant} className={cn("mb", state === "copied" && "text-success", className)} onClick={copy} {...props}>
        <Stack
          active={state}
          items={{
            idle: <><Copy aria-hidden className="size-4" />{children}</>,
            copied: <><Check aria-hidden className="mb-pop size-4" />{copiedLabel}</>,
            failed: <><X aria-hidden className="size-4" />{failedLabel}</>,
          }}
        />
        <span role="status" className="sr-only">{state === "copied" ? copiedLabel : state === "failed" ? failedLabel : ""}</span>
      </Button>
    );
  },
);
CopyButton.displayName = "CopyButton";

/* ---------- Status (working → done / failed) ---------- */
export interface StatusButtonProps extends BaseProps {
  /** The action. Resolve for "done", throw or reject for "failed". */
  onAction: () => Promise<unknown>;
  children: React.ReactNode;
  pendingLabel?: React.ReactNode;
  doneLabel?: React.ReactNode;
  failedLabel?: React.ReactNode;
  /** How long the done/failed state stays before the button returns to normal. */
  resetMs?: number;
}

export function StatusButton({ onAction, children, pendingLabel = "กำลังดำเนินการ", doneLabel = "สำเร็จ", failedLabel = "ไม่สำเร็จ ลองอีกครั้ง", resetMs = 1800, className, disabled, ...props }: StatusButtonProps) {
  const [state, setState] = React.useState<"idle" | "pending" | "done" | "failed">("idle");
  const { ref, shake } = useShake<HTMLButtonElement>();
  const later = useTimer();
  const run = async () => {
    if (state === "pending") return;
    setState("pending");
    try {
      await onAction();
      setState("done");
    } catch {
      setState("failed");
      shake();
    }
    later(() => setState("idle"), resetMs);
  };
  return (
    <Button
      ref={ref}
      loading={state === "pending"}
      disabled={disabled}
      className={cn("mb", state === "done" && "mb-ok", state === "failed" && "mb-fail", className)}
      onClick={run}
      {...props}
    >
      <Stack
        active={state}
        items={{
          idle: children,
          pending: pendingLabel,
          done: <><CheckDrawIcon play={state === "done" ? 1 : 0} className="size-4" />{doneLabel}</>,
          failed: <><X aria-hidden className="size-4" />{failedLabel}</>,
        }}
      />
      <span role="status" className="sr-only">{state === "pending" ? pendingLabel : state === "done" ? doneLabel : state === "failed" ? failedLabel : ""}</span>
    </Button>
  );
}

/* ---------- Celebrate ---------- */
export interface CelebrateButtonProps extends BaseProps {
  /** Runs first; confetti plays only if it doesn't throw. Can be async. */
  onAction?: () => unknown;
  children: React.ReactNode;
}

export function CelebrateButton({ onAction, children, className, ...props }: CelebrateButtonProps) {
  const [busy, setBusy] = React.useState(false);
  const run = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    setBusy(true);
    try {
      await onAction?.();
      confettiFrom(el);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button loading={busy} className={cn("mb mb-lift", className)} onClick={run} {...props}>
      {children}
    </Button>
  );
}
