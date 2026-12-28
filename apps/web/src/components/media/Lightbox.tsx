"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { haptic, springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import "./media.css";

export interface GalleryImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface LightboxGalleryProps {
  images: GalleryImage[];
  /** Grid of thumbnails (default) or one row that scrolls sideways. */
  layout?: "grid" | "row";
  className?: string;
}

/**
 * แกลเลอรีรูปเต็มจอ: tapping a thumbnail makes it grow into the full-screen view from where it sat. Swipe sideways
 * (or use the arrow keys and buttons) to move between pictures, with the picture following the finger and a flick
 * carrying it over; swipe down, press Escape or tap ✕ and it shrinks back into its thumbnail.
 */
export function LightboxGallery({ images, layout = "grid", className }: LightboxGalleryProps) {
  const [open, setOpen] = React.useState<number | null>(null);
  const thumbs = React.useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <>
      <ul className={cn("lbg", className)} data-layout={layout}>
        {images.map((img, i) => (
          <li key={img.src + i}>
            <button ref={(el) => { thumbs.current[i] = el; }} type="button" className="lbg-thumb" data-hidden={open === i || undefined} onClick={() => setOpen(i)} aria-label={`ดูรูปเต็มจอ: ${img.alt}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- pictures come from any source, sized by the grid */}
              <img src={img.src} alt="" loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && typeof document !== "undefined" &&
        createPortal(<LightboxView images={images} start={open} thumbs={thumbs} onIndex={setOpen} onClose={() => setOpen(null)} />, document.body)}
    </>
  );
}

function LightboxView({ images, start, thumbs, onIndex, onClose }: {
  images: GalleryImage[]; start: number; thumbs: React.RefObject<(HTMLButtonElement | null)[]>; onIndex: (i: number) => void; onClose: () => void;
}) {
  const [index, setIndex] = React.useState(start);
  const stage = React.useRef<HTMLDivElement>(null);
  const pic = React.useRef<HTMLImageElement>(null);
  const shade = React.useRef<HTMLDivElement>(null);
  const springs$ = useSprings();
  const busy = React.useRef(false);
  const img = images[index]!;

  // FLIP between the thumbnail's box and the picture's resting box: t = 0 at the thumbnail, 1 at rest
  const place = React.useCallback((t: number, i: number) => {
    const el = pic.current;
    const from = thumbs.current?.[i]?.getBoundingClientRect();
    if (!el) return;
    if (shade.current) shade.current.style.opacity = String(t);
    if (!from) {
      el.style.transform = `scale(${0.9 + 0.1 * t})`;
      el.style.opacity = String(t);
      return;
    }
    el.style.transform = "none";
    const to = el.getBoundingClientRect();
    const dx = (from.left + from.width / 2 - (to.left + to.width / 2)) * (1 - t);
    const dy = (from.top + from.height / 2 - (to.top + to.height / 2)) * (1 - t);
    const s = Math.max(from.width / to.width, from.height / to.height);
    el.style.transform = `translate(${dx}px, ${dy}px) scale(${s + (1 - s) * t})`;
    el.style.opacity = "1";
  }, [thumbs]);

  const close = React.useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    await springs$.run("t", 1, 0, (t) => place(t, index), springs.firm);
    onClose();
    thumbs.current?.[index]?.focus({ preventScroll: true });
  }, [index, onClose, place, springs$, thumbs]);

  const go = React.useCallback(async (dir: 1 | -1, fromDx = 0, velocity = 0) => {
    const next = index + dir;
    const el = pic.current;
    const w = stage.current?.offsetWidth ?? 400;
    if (!el || next < 0 || next >= images.length || busy.current) {
      // at either end the picture resists and springs back
      if (el) springs$.run("x", fromDx, 0, (x) => (el.style.translate = `${x}px 0`), { ...springs.snappy, velocity });
      return;
    }
    busy.current = true;
    haptic(8);
    await springs$.run("x", fromDx, -dir * w, (x) => (el.style.translate = `${x}px 0`), { ...springs.firm, velocity });
    setIndex(next);
    onIndex(next);
    el.style.translate = `${dir * w}px 0`;
    busy.current = false;
    springs$.run("x", dir * w, 0, (x) => (el.style.translate = `${x}px 0`), springs.snappy);
  }, [images.length, index, onIndex, springs$]);

  React.useLayoutEffect(() => {
    const el = pic.current;
    const run = () => {
      place(0, start);
      springs$.run("t", 0, 1, (t) => place(t, start), springs.snappy);
    };
    if (el && !el.complete) el.addEventListener("load", run, { once: true });
    else run();
    stage.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = was;
    };
  }, [place, springs$, start]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") void close();
    else if (e.key === "ArrowRight") void go(1);
    else if (e.key === "ArrowLeft") void go(-1);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || busy.current) return;
    const el = pic.current;
    if (!el) return;
    const target = e.currentTarget;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let axis: "x" | "y" | null = null;
    let d = 0;
    let last = { p: 0, t: performance.now() };
    let v = 0;
    target.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - x0;
      const dy = ev.clientY - y0;
      if (!axis && Math.hypot(dx, dy) > 8) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (!axis) return;
      d = axis === "x" ? dx : Math.max(0, dy);
      const now = performance.now();
      v = ((d - last.p) / Math.max(1, now - last.t)) * 1000;
      last = { p: d, t: now };
      if (axis === "x") el.style.translate = `${d}px 0`;
      else {
        el.style.translate = `0 ${d}px`;
        el.style.scale = String(1 - Math.min(0.3, d / 1200));
        if (shade.current) shade.current.style.opacity = String(1 - Math.min(0.8, d / 400));
      }
    };
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      const w = stage.current?.offsetWidth ?? 400;
      if (axis === "x") {
        if (d < -w / 4 || v < -600) void go(1, d, v);
        else if (d > w / 4 || v > 600) void go(-1, d, v);
        else springs$.run("x", d, 0, (x) => (el.style.translate = `${x}px 0`), { ...springs.snappy, velocity: v });
      } else if (axis === "y") {
        if (d > 120 || v > 700) {
          el.style.translate = "";
          el.style.scale = "";
          void close();
        } else {
          springs$.run("y", d, 0, (y) => {
            el.style.translate = `0 ${y}px`;
            el.style.scale = String(1 - Math.min(0.3, y / 1200));
            if (shade.current) shade.current.style.opacity = String(1 - Math.min(0.8, y / 400));
          }, springs.snappy);
        }
      }
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  return (
    <div className="lbx" role="dialog" aria-modal="true" aria-label={`รูป ${index + 1} จาก ${images.length}`} onKeyDown={onKeyDown}>
      <div ref={shade} className="lbx-shade" onClick={() => void close()} aria-hidden />
      <div ref={stage} className="lbx-stage" tabIndex={-1} onPointerDown={onPointerDown}>
        {/* eslint-disable-next-line @next/next/no-img-element -- full-size picture of any origin */}
        <img ref={pic} src={img.src} alt={img.alt} className="lbx-pic" draggable={false} />
      </div>
      <div className="lbx-bar">
        <span className="lbx-count" aria-live="polite">{index + 1} / {images.length}</span>
        {img.caption && <span className="lbx-caption">{img.caption}</span>}
        <button type="button" className="lbx-btn lbx-close" aria-label="ปิดรูปเต็มจอ" onClick={() => void close()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      {images.length > 1 && (
        <>
          <button type="button" className="lbx-btn lbx-prev" aria-label="รูปก่อนหน้า" disabled={index === 0} onClick={() => void go(-1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" className="lbx-btn lbx-next" aria-label="รูปถัดไป" disabled={index === images.length - 1} onClick={() => void go(1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </>
      )}
    </div>
  );
}
