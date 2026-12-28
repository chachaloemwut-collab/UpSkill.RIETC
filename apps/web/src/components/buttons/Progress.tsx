"use client";
import * as React from "react";
import { buttonClass, type buttonSizes, type buttonVariants } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import { haptic, shakeX, springs } from "./physics";
import { CrossIcon, TickIcon, TrayIcon, useSprings, useTimers } from "./shared";
import "./advanced-buttons.css";

type NativeButton = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children">;
type Phase = "idle" | "working" | "done" | "failed";
/** Lets the action report how far it has got, from 0 to 1. Optional: without it the ring spins. */
export type ReportProgress = (progress: number) => void;

function Labels({ phase, items }: { phase: Phase; items: Partial<Record<Phase, React.ReactNode>> }) {
  return (
    <span className="ab-labels">
      {(Object.keys(items) as Phase[]).map((k) => (
        <span key={k} data-on={phase === k ? "true" : "false"} aria-hidden={phase === k ? undefined : true}>
          {items[k]}
        </span>
      ))}
    </span>
  );
}

/* ---------- Submit that turns into a progress ring ---------- */
export interface MorphSubmitButtonProps extends NativeButton {
  /** Runs when pressed. Resolve for done, throw for failed. Call `report(0..1)` to show real progress. */
  onAction: (report: ReportProgress) => Promise<unknown>;
  children: React.ReactNode;
  doneLabel?: React.ReactNode;
  failedLabel?: React.ReactNode;
  workingLabel?: string;
  /** How long done/failed stays before returning to normal; 0 keeps it. */
  resetMs?: number;
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
}

/**
 * ส่งงาน: the button gathers itself into a circle, the ring fills as the work goes, the circle pops with a tick and
 * opens back out as "ส่งแล้ว". If it fails it turns red, shakes and opens as "ลองอีกครั้ง".
 */
export function MorphSubmitButton({ onAction, children, doneLabel = "ส่งแล้ว", failedLabel = "ส่งไม่สำเร็จ ลองอีกครั้ง", workingLabel = "กำลังส่ง", resetMs = 2400, variant = "default", size = "lg", className, disabled, ...props }: MorphSubmitButtonProps) {
  const [phase, setPhase] = React.useState<Phase>("idle");
  const ref = React.useRef<HTMLButtonElement>(null);
  const bar = React.useRef<SVGCircleElement>(null);
  const ring = React.useRef<SVGSVGElement>(null);
  const springs$ = useSprings();
  const later = useTimers();

  const run = async () => {
    const el = ref.current;
    if (!el || phase === "working" || disabled) return;
    const wide = el.offsetWidth;
    const tall = el.offsetHeight;
    let shown = 0;
    let reported = false;
    const setRing = (p: number) => bar.current?.style.setProperty("stroke-dashoffset", String(100 - p * 100));
    const report: ReportProgress = (p) => {
      reported = true;
      ring.current?.removeAttribute("data-spin");
      const target = Math.max(0, Math.min(1, p));
      springs$.run("p", shown, target, (v) => setRing((shown = v)), springs.firm);
    };

    setPhase("working");
    el.dataset.stage = "circle";
    ring.current?.setAttribute("data-spin", "");
    setRing(0);
    el.style.width = `${wide}px`;
    springs$.run("w", wide, tall, (w) => (el.style.width = `${w}px`), springs.snappy);

    const started = performance.now();
    let ok = true;
    try {
      await onAction(report);
    } catch {
      ok = false;
    }
    // Give the circle a moment on screen even when the action is instant, so the story reads.
    const wait = Math.max(0, 650 - (performance.now() - started));
    await new Promise((r) => setTimeout(r, wait));

    if (ok) {
      ring.current?.removeAttribute("data-spin");
      await springs$.run("p", reported ? shown : 0.75, 1, (v) => setRing((shown = v)), springs.firm);
      setPhase("done");
      haptic(14);
      springs$.run("s", 1, 1, (s) => (el.style.scale = String(s)), { ...springs.bouncy, velocity: 2.5 });
      await new Promise((r) => setTimeout(r, 520));
    } else {
      ring.current?.removeAttribute("data-spin");
      setPhase("failed");
      haptic(30);
      await shakeX(el);
    }
    el.dataset.stage = "wide";
    await springs$.run("w", tall, wide, (w) => (el.style.width = `${w}px`), springs.snappy);
    el.style.width = "";
    el.style.scale = "";
    if (resetMs > 0) later("reset", () => setPhase("idle"), resetMs);
  };

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      aria-busy={phase === "working" || undefined}
      aria-disabled={phase === "working" || undefined}
      data-phase={phase}
      className={buttonClass(variant, size, cn("ab ab-morph", className))}
      onClick={run}
      {...props}
    >
      <Labels
        phase={phase}
        items={{
          idle: children,
          working: children,
          done: <><TickIcon className="size-4" />{doneLabel}</>,
          failed: <><CrossIcon className="size-4" />{failedLabel}</>,
        }}
      />
      <svg ref={ring} viewBox="0 0 24 24" aria-hidden className="ab-morph-ring">
        <circle cx="12" cy="12" r="9.5" className="ab-ring-track" />
        <circle ref={bar} cx="12" cy="12" r="9.5" pathLength={100} className="ab-ring-bar" />
      </svg>
      <TickIcon className="ab-morph-tick" />
      <span role="status" className="sr-only">{phase === "working" ? workingLabel : phase === "done" ? doneLabel : phase === "failed" ? failedLabel : ""}</span>
    </button>
  );
}

/* ---------- The same morph, driven by a form's own submit state ---------- */
export interface SubmitMorphButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** True while the form is being sent (the form's own busy state). */
  pending: boolean;
  /** Set once sending has finished: done shows a tick, failed turns red and shakes. Neither keeps the normal label. */
  done?: boolean;
  failed?: boolean;
  children: React.ReactNode;
  doneLabel?: React.ReactNode;
  failedLabel?: React.ReactNode;
  workingLabel?: string;
  /** Go back to the normal label this long after done/failed; 0 (default) keeps the result until the next send. */
  resetMs?: number;
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
}

/**
 * MorphSubmitButton for an ordinary <form onSubmit>: the form keeps its own submit handler, validation and busy
 * state, and the button follows them. While `pending` it gathers into a spinning ring; when sending ends it opens
 * back out with a tick (`done`), red with a shake (`failed`), or as it was (the form stopped before sending).
 */
export function SubmitMorphButton({ pending, done = false, failed = false, children, doneLabel = "ส่งแล้ว", failedLabel = "ส่งไม่สำเร็จ ลองอีกครั้ง", workingLabel = "กำลังส่ง", resetMs = 0, variant = "default", size = "md", type = "submit", className, disabled, ...props }: SubmitMorphButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const ring = React.useRef<SVGSVGElement>(null);
  const wide = React.useRef(0);
  const was = React.useRef(pending);
  const springs$ = useSprings();
  const later = useTimers();
  // Set once the result has been shown for resetMs; cleared when the next send starts
  const [settled, setSettled] = React.useState(false);
  const phase: Phase = pending ? "working" : settled ? "idle" : done ? "done" : failed ? "failed" : "idle";

  React.useEffect(() => {
    const el = ref.current;
    if (!el || was.current === pending) return;
    was.current = pending;
    const tall = el.offsetHeight;
    if (pending) {
      wide.current = el.offsetWidth;
      el.dataset.stage = "circle";
      ring.current?.setAttribute("data-spin", "");
      el.style.width = `${wide.current}px`;
      springs$.run("w", wide.current, tall, (w) => (el.style.width = `${w}px`), springs.snappy);
      later("reset", () => setSettled(false), 0);
      return;
    }
    if (resetMs > 0 && (done || failed)) later("reset", () => setSettled(true), resetMs);
    ring.current?.removeAttribute("data-spin");
    if (done) haptic(14);
    if (failed) {
      haptic(30);
      void shakeX(el);
    }
    el.dataset.stage = "wide";
    void springs$.run("w", tall, wide.current || tall, (w) => (el.style.width = `${w}px`), springs.snappy).then(() => {
      el.style.width = "";
    });
  }, [pending, done, failed, resetMs, springs$, later]);

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={pending || undefined}
      data-phase={phase}
      className={buttonClass(variant, size, cn("ab ab-morph", className))}
      {...props}
    >
      <Labels
        phase={phase}
        items={{
          idle: children,
          working: children,
          done: <><TickIcon className="size-4" />{doneLabel}</>,
          failed: <><CrossIcon className="size-4" />{failedLabel}</>,
        }}
      />
      <svg ref={ring} viewBox="0 0 24 24" aria-hidden className="ab-morph-ring">
        <circle cx="12" cy="12" r="9.5" className="ab-ring-track" />
        <circle cx="12" cy="12" r="9.5" pathLength={100} className="ab-ring-bar" style={{ strokeDashoffset: 72 }} />
      </svg>
      <TickIcon className="ab-morph-tick" />
      <span role="status" className="sr-only">{phase === "working" ? workingLabel : phase === "done" ? doneLabel : phase === "failed" ? failedLabel : ""}</span>
    </button>
  );
}

/* ---------- Download with a liquid fill ---------- */
export interface DownloadButtonProps extends NativeButton {
  /** Runs the download. Call `report(0..1)`; without it the fill creeps forward on its own until done. */
  onDownload: (report: ReportProgress) => Promise<unknown>;
  children: React.ReactNode;
  doneLabel?: React.ReactNode;
  failedLabel?: React.ReactNode;
  resetMs?: number;
  size?: keyof typeof buttonSizes;
}

/**
 * ดาวน์โหลด: the arrow keeps dropping into the tray while the button fills up like a glass of water, with a moving
 * wave on top and the percentage counting up. When it's done the tray catches a tick and the button bounces.
 */
export function DownloadButton({ onDownload, children, doneLabel = "ดาวน์โหลดแล้ว", failedLabel = "ดาวน์โหลดไม่สำเร็จ", resetMs = 3000, size = "lg", className, disabled, ...props }: DownloadButtonProps) {
  const [phase, setPhase] = React.useState<Phase>("idle");
  const ref = React.useRef<HTMLButtonElement>(null);
  const pct = React.useRef<HTMLSpanElement>(null);
  const springs$ = useSprings();
  const later = useTimers();

  const run = async () => {
    const el = ref.current;
    if (!el || phase === "working" || disabled) return;
    let shown = 0;
    let target = 0;
    let reported = false;
    const paint = (v: number) => {
      shown = v;
      el.style.setProperty("--ab-level", String(v));
      if (pct.current) pct.current.textContent = `${Math.round(v * 100)}%`;
    };
    const move = (to: number) => {
      springs$.run("p", shown, to, paint, springs.firm);
    };
    const report: ReportProgress = (p) => {
      reported = true;
      target = Math.max(target, Math.min(1, p));
      move(target);
    };
    // No real progress yet: creep toward 90% so it never looks stuck, then let real reports take over.
    const creep = setInterval(() => {
      if (reported) return;
      target += (0.9 - target) * 0.12;
      move(target);
    }, 220);

    paint(0);
    setPhase("working");
    let ok = true;
    try {
      await onDownload(report);
    } catch {
      ok = false;
    }
    clearInterval(creep);
    if (ok) {
      await springs$.run("p", shown, 1, paint, springs.firm);
      setPhase("done");
      haptic(14);
      springs$.run("y", 0, 0, (y) => (el.style.translate = `0 ${y}px`), { ...springs.bouncy, velocity: -140 });
    } else {
      setPhase("failed");
      haptic(30);
      springs$.run("p", shown, 0, paint, springs.firm);
      await shakeX(el);
    }
    if (resetMs > 0) later("reset", () => { setPhase("idle"); paint(0); el.style.translate = ""; }, resetMs);
  };

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      aria-busy={phase === "working" || undefined}
      aria-disabled={phase === "working" || undefined}
      data-phase={phase}
      className={buttonClass("default", size, cn("ab ab-download", className))}
      onClick={run}
      {...props}
    >
      <span aria-hidden className="ab-liquid" />
      <TrayIcon className="ab-tray size-5" />
      <Labels
        phase={phase}
        items={{
          idle: children,
          working: <>กำลังดาวน์โหลด <span ref={pct} className="inline-block min-w-[4ch] text-end tabular-nums">0%</span></>,
          done: doneLabel,
          failed: failedLabel,
        }}
      />
      <span role="status" className="sr-only">{phase === "working" ? "กำลังดาวน์โหลด" : phase === "done" ? doneLabel : phase === "failed" ? failedLabel : ""}</span>
    </button>
  );
}
