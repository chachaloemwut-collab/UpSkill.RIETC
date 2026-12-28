"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import "./media.css";

type Pt = [number, number];
// The play triangle is drawn as two halves so each half can turn into one pause bar
const PLAY: [Pt[], Pt[]] = [
  [[8, 5], [12, 7.3], [12, 16.7], [8, 19]],
  [[12, 7.3], [19, 12], [19, 12], [12, 16.7]],
];
const PAUSE: [Pt[], Pt[]] = [
  [[6.5, 5], [10.5, 5], [10.5, 19], [6.5, 19]],
  [[13.5, 5], [17.5, 5], [17.5, 19], [13.5, 19]],
];
const mix = (a: Pt[], b: Pt[], t: number) => `M${a.map((p, i) => `${(p[0] + (b[i]![0] - p[0]) * t).toFixed(2)} ${(p[1] + (b[i]![1] - p[1]) * t).toFixed(2)}`).join("L")}Z`;

export interface PlayPauseButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  /** 0..1: draws how far the clip has played as a ring around the button. */
  progress?: number;
  size?: number;
}

/**
 * ปุ่มเล่น/หยุด: the triangle splits into two halves that slide and straighten into the two pause bars (and back),
 * on a spring, so the change reads as one shape turning into the other. A ring around it can show how far the clip
 * has played. The accessible name says what pressing it does next.
 */
export function PlayPauseButton({ playing, onPlayingChange, progress, size = 56, className, ...props }: PlayPauseButtonProps) {
  const left = React.useRef<SVGPathElement>(null);
  const right = React.useRef<SVGPathElement>(null);
  const shown = React.useRef(playing ? 1 : 0);
  const springs$ = useSprings();
  React.useEffect(() => {
    springs$.run("t", shown.current, playing ? 1 : 0, (t) => {
      shown.current = t;
      left.current?.setAttribute("d", mix(PLAY[0], PAUSE[0], t));
      right.current?.setAttribute("d", mix(PLAY[1], PAUSE[1], t));
    }, springs.snappy);
  }, [playing, springs$]);
  const p = progress === undefined ? null : Math.max(0, Math.min(1, progress));
  return (
    <button
      type="button"
      aria-label={playing ? "หยุดชั่วคราว" : "เล่น"}
      aria-pressed={playing}
      className={cn("ppb", className)}
      style={{ width: size, height: size }}
      onClick={() => onPlayingChange(!playing)}
      {...props}
    >
      {p !== null && (
        <svg viewBox="0 0 40 40" aria-hidden className="ppb-ring">
          <circle cx="20" cy="20" r="18" className="ppb-ring-track" />
          <circle cx="20" cy="20" r="18" pathLength={100} className="ppb-ring-bar" style={{ strokeDashoffset: 100 - p * 100 }} />
        </svg>
      )}
      <svg viewBox="0 0 24 24" aria-hidden className="ppb-icon">
        <path ref={left} d={mix(PLAY[0], PAUSE[0], playing ? 1 : 0)} />
        <path ref={right} d={mix(PLAY[1], PAUSE[1], playing ? 1 : 0)} />
      </svg>
    </button>
  );
}
