"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { haptic, springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import "./overlays.css";

export interface OriginSheetProps {
  open: boolean;
  /** Called with false once the closing motion has finished (Escape, the backdrop, the close button or a swipe down). */
  onOpenChange: (open: boolean) => void;
  /** The button that opened it: the panel grows out of it and shrinks back into it, and focus returns to it. */
  originRef?: React.RefObject<HTMLElement | null>;
  title: string;
  description?: string;
  children: React.ReactNode;
  /** Hide the × button (e.g. when the content has its own Cancel). */
  hideClose?: boolean;
  /** sheet: a bottom sheet on phones (default). expand: grows out of the origin on phones too, almost full screen. */
  variant?: "sheet" | "expand";
  className?: string;
}

const NARROW = "(max-width: 639px)";
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * หน้าต่างที่เปิดจากปุ่มที่กด: on a wide screen the panel grows out of the button that opened it, on a spring, and
 * shrinks back into it when closed. On a phone it is a bottom sheet with weight: drag it down and it follows the
 * finger, flick it or drag it past a third of its height and it drops away, let go early and it springs back.
 * Escape, the backdrop and the × close it the same way. Focus moves into it and goes back to the button.
 */
export function OriginSheet(props: OriginSheetProps) {
  if (!props.open || typeof document === "undefined") return null;
  return createPortal(<SheetPanel {...props} />, document.body);
}

function SheetPanel({ onOpenChange, originRef, title, description, children, hideClose, variant = "sheet", className }: OriginSheetProps) {
  const asSheet = React.useCallback(() => variant === "sheet" && window.matchMedia(NARROW).matches, [variant]);
  const panel = React.useRef<HTMLDivElement>(null);
  const backdrop = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const springs$ = useSprings();
  const closing = React.useRef(false);
  const titleId = React.useId();
  const descId = React.useId();

  // t runs 0 (at the button / below the screen) → 1 (open). drag is the sheet's extra offset in px.
  const paint = React.useCallback((t: number, drag = 0) => {
    const p = panel.current;
    const b = backdrop.current;
    if (!p || !b) return;
    b.style.opacity = String(Math.max(0, Math.min(1, t)) * (1 - Math.min(1, drag / 600)));
    if (asSheet()) {
      const h = p.offsetHeight;
      p.style.transform = `translateY(${(1 - t) * h + drag}px)`;
      p.style.opacity = "1";
      if (body.current) body.current.style.opacity = "1";
      return;
    }
    const o = originRef?.current?.getBoundingClientRect();
    if (!o || !o.width) {
      p.style.transform = `translateY(${(1 - t) * 24}px) scale(${0.94 + 0.06 * t})`;
      p.style.opacity = String(Math.min(1, t * 1.6));
      return;
    }
    // FLIP: measure the panel where it rests, then draw it squeezed into the button's box
    const r = p.getBoundingClientRect();
    const restW = p.offsetWidth;
    const restH = p.offsetHeight;
    const restX = r.left + r.width / 2 - (p.dataset.tx ? Number(p.dataset.tx) : 0);
    const restY = r.top + r.height / 2 - (p.dataset.ty ? Number(p.dataset.ty) : 0);
    const dx = (o.left + o.width / 2 - restX) * (1 - t);
    const dy = (o.top + o.height / 2 - restY) * (1 - t);
    const sx = o.width / restW + (1 - o.width / restW) * t;
    const sy = o.height / restH + (1 - o.height / restH) * t;
    p.dataset.tx = String(dx);
    p.dataset.ty = String(dy);
    p.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
    p.style.opacity = String(Math.min(1, 0.4 + t));
    if (body.current) body.current.style.opacity = String(Math.max(0, Math.min(1, (t - 0.45) / 0.55)));
  }, [originRef, asSheet]);

  const close = React.useCallback(async (velocity = 0, from = 1, drag = 0) => {
    if (closing.current) return;
    closing.current = true;
    const h = panel.current?.offsetHeight ?? 400;
    if (asSheet() && drag) {
      // keep the flick's speed: finish the fall from where the finger let go
      await springs$.run("drag", drag, h + 40, (d) => paint(1, d), { ...springs.firm, velocity });
    } else {
      await springs$.run("t", from, 0, (t) => paint(t), springs.firm);
    }
    onOpenChange(false);
    originRef?.current?.focus({ preventScroll: true });
  }, [onOpenChange, originRef, paint, springs$, asSheet]);

  React.useLayoutEffect(() => {
    paint(0);
    springs$.run("t", 0, 1, (t) => paint(t), springs.snappy);
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel.current)?.focus({ preventScroll: true });
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = was;
    };
  }, [paint, springs$]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      void close();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // Swipe down to close (bottom sheet only); starts on the handle and the header
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!asSheet() || e.button !== 0) return;
    const grip = e.currentTarget;
    const y0 = e.clientY;
    let dy = 0;
    let lastY = y0;
    let lastT = performance.now();
    let v = 0;
    grip.setPointerCapture(e.pointerId);
    springs$.run("t", 1, 1, () => {}, springs.firm);
    const move = (ev: PointerEvent) => {
      const raw = ev.clientY - y0;
      // pulled up: a little give, like a rubber band
      dy = raw < 0 ? raw * 0.2 : raw;
      const now = performance.now();
      v = ((ev.clientY - lastY) / Math.max(1, now - lastT)) * 1000;
      lastY = ev.clientY;
      lastT = now;
      paint(1, dy);
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      const h = panel.current?.offsetHeight ?? 400;
      if (dy > h / 3 || v > 900) {
        haptic(10);
        void close(v, 1, dy);
      } else {
        springs$.run("drag", dy, 0, (d) => paint(1, d), { ...springs.snappy, velocity: v });
      }
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  };

  return (
    <div className="osh" onKeyDown={onKeyDown}>
      <div ref={backdrop} className="osh-backdrop" onClick={() => void close()} aria-hidden />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descId : undefined} tabIndex={-1} data-variant={variant} className={cn("osh-panel", className)}>
        <div className="osh-grip" onPointerDown={onPointerDown}>
          <span aria-hidden className="osh-handle" />
          <div className="osh-head">
            <div className="osh-titles">
              <h2 id={titleId} className="osh-title">{title}</h2>
              {description && <p id={descId} className="osh-desc">{description}</p>}
            </div>
            {!hideClose && (
              <button type="button" className="osh-close" aria-label="ปิด" onClick={() => void close()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            )}
          </div>
        </div>
        <div ref={body} className="osh-body">{children}</div>
      </div>
    </div>
  );
}
