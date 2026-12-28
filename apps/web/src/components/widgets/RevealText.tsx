"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { useInView } from "@/components/ui/motion";
import "./widgets.css";

/** Thai has no spaces between words, so split with the browser's word segmenter where it has one. */
function segments(text: string) {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: "word" }) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter;
  if (!Seg) return text.split(/(\s+)/);
  return Array.from(new Seg("th", { granularity: "word" }).segment(text), (s) => s.segment);
}

/**
 * หัวข้อที่ค่อย ๆ ปรากฏ: the words of a heading come into focus one after another, from a blur and a little below,
 * the first time it scrolls into view. The text is in the page from the start, so search engines and screen
 * readers get it whole.
 */
export function RevealText({ text, as: Tag = "h2", className }: { text: string; as?: "h1" | "h2" | "h3" | "p"; className?: string }) {
  const ref = React.useRef<HTMLElement>(null);
  const seen = useInView(ref);
  const parts = segments(text);
  const isSpace = (p: string) => /^\s+$/.test(p);
  const order = parts.map((_, i) => parts.slice(0, i).filter((q) => !isSpace(q)).length);
  return (
    <Tag ref={ref as React.Ref<HTMLHeadingElement & HTMLParagraphElement>} className={cn("rt", className)} data-seen={seen || undefined} aria-label={text}>
      {parts.map((p, i) => (isSpace(p) ? p : <span key={i} className="rt-w" aria-hidden style={{ "--i": order[i] } as React.CSSProperties}>{p}</span>))}
    </Tag>
  );
}
