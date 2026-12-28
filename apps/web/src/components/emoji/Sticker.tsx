"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { haptic } from "@/components/buttons/physics";
import "./emoji.css";

export interface CelebrationStickerProps {
  /** The big line, e.g. "เรียนจบแล้ว!" */
  title?: string;
  /** A smaller line under it, e.g. the course name. */
  subtitle?: string;
  /** Size of the sticker in px. */
  size?: number;
  /** Bump to slap the sticker on again. */
  replayKey?: number;
  className?: string;
}

// A scalloped edge: 18 bumps around a circle
const EDGE = (() => {
  const n = 18;
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 === 0 ? 58 : 52;
    pts.push(`${(60 + r * Math.cos(a)).toFixed(2)},${(60 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
})();

/**
 * สติกเกอร์ฉลองเรียนจบ: the sticker is slapped onto the page (it drops in big and tilted, squashes and settles),
 * the graduation cap is tossed up and spins back down, a light sweeps across it as if it had just been peeled, and
 * confetti bursts from behind it. The words are real text, so screen readers read them. Original drawing.
 */
export function CelebrationSticker({ title = "เรียนจบแล้ว!", subtitle, size = 168, replayKey = 0, className }: CelebrationStickerProps) {
  React.useEffect(() => {
    const t = setTimeout(() => haptic(16), 260);
    return () => clearTimeout(t);
  }, [replayKey]);
  return (
    <figure key={replayKey} className={cn("cst", className)} style={{ width: size, height: size }} aria-label={[title, subtitle].filter(Boolean).join(" ")}>
      <span aria-hidden className="cst-confetti">
        {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--a": `${i * 36}deg`, "--d": `${(i % 3) * 40}ms` } as React.CSSProperties} />)}
      </span>
      <svg viewBox="0 0 120 120" className="cst-art" aria-hidden>
        <polygon points={EDGE} className="cst-edge" />
        <circle cx="60" cy="60" r="46" className="cst-face" />
        <circle cx="60" cy="60" r="46" className="cst-ring" />
        <g className="cst-cap">
          <path d="M60 26 86 36 60 46 34 36z" className="cst-cap-top" />
          <path d="M46 41v8c0 4 6 7 14 7s14-3 14-7v-8l-14 5z" className="cst-cap-base" />
          <path d="M86 36v12" className="cst-tassel-cord" />
          <circle cx="86" cy="50" r="2.6" className="cst-tassel" />
        </g>
        <path d="M18 40 L50 96" className="cst-shine" />
      </svg>
      <figcaption className="cst-text">
        <span className="cst-title">{title}</span>
        {subtitle && <span className="cst-sub">{subtitle}</span>}
      </figcaption>
    </figure>
  );
}
