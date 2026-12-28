"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import "./media.css";

export interface FlipCourseCardProps {
  /** The front: picture, name and the main facts. */
  front: React.ReactNode;
  /** The back: what the course covers, who it is for, the action. */
  back: React.ReactNode;
  /** The course name, used for the flip buttons' names. */
  title: string;
  className?: string;
}

/**
 * การ์ดคอร์สพลิกดูรายละเอียด: "ดูรายละเอียด" turns the card over on its vertical axis, with a little lift and a
 * shadow that follows the turn, and "กลับ" turns it back. The hidden side is inert, so keyboard and screen readers
 * only ever reach the side that faces them. With reduced motion the sides cross-fade instead.
 */
export function FlipCourseCard({ front, back, title, className }: FlipCourseCardProps) {
  const [flipped, setFlipped] = React.useState(false);
  const backBtn = React.useRef<HTMLButtonElement>(null);
  const frontBtn = React.useRef<HTMLButtonElement>(null);
  const turn = (to: boolean) => {
    setFlipped(to);
    // move focus to the side that now faces the reader, once it has turned far enough to be reachable
    setTimeout(() => (to ? backBtn : frontBtn).current?.focus({ preventScroll: true }), 260);
  };
  return (
    <div className={cn("fcc", className)} data-flipped={flipped || undefined}>
      <div className="fcc-inner">
        <section className="fcc-side fcc-front" inert={flipped} aria-hidden={flipped || undefined}>
          {front}
          <button ref={frontBtn} type="button" className="fcc-turn" onClick={() => turn(true)} aria-label={`ดูรายละเอียด ${title}`}>
            ดูรายละเอียด
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4" /></svg>
          </button>
        </section>
        <section className="fcc-side fcc-back" inert={!flipped} aria-hidden={!flipped || undefined}>
          {back}
          <button ref={backBtn} type="button" className="fcc-turn" onClick={() => turn(false)} aria-label={`กลับไปด้านหน้า ${title}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>
            กลับ
          </button>
        </section>
      </div>
    </div>
  );
}
