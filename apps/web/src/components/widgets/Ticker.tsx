"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import "./widgets.css";

/**
 * ตัวเลขแบบมาตรวัด: each digit is a reel that turns to its new value on a spring, so a change of 41 → 47 turns
 * only the ones place. Separators and units stay still. Screen readers get the plain text once.
 */
export function Ticker({ value, format = (n) => n.toLocaleString("th-TH"), className }: { value: number; format?: (n: number) => string; className?: string }) {
  const text = format(value);
  const chars = Array.from(text);
  return (
    <span className={cn("tk", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((c, i) => {
        const k = chars.length - i; // keyed from the right, so places keep their reel when the number grows
        return /\d/.test(c) ? (
          <span key={k} className="tk-reel" aria-hidden>
            <span className="tk-strip" style={{ "--d": Number(c) } as React.CSSProperties}>
              {"0123456789".split("").map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        ) : (
          <span key={`s${k}`} className="tk-sep" aria-hidden>{c}</span>
        );
      })}
    </span>
  );
}
