"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import "./emoji.css";

/*
 * UpSkill's own emoji, drawn as SVG with moving parts so each one acts out its feeling: the smile blinks, the
 * laughing face shakes and its tears fly, the heart eyes beat, the sad face's tear runs down, the angry face goes red
 * and lets off steam, the flame flickers, the trophy catches the light, the party popper bursts. Round two: the tired
 * face sags and a drop of sweat runs, the sleepy one nods off under floating Zs, the focused one narrows its eyes and
 * its brow glints, the book's pages flip, the rocket rumbles on its flame, the bulb lights up. Original drawings,
 * not copies of any platform's emoji set.
 */
export const emojiNames = ["smile", "laugh", "love", "wow", "sad", "angry", "think", "clap", "fire", "trophy", "party", "star", "check", "tired", "sleepy", "focus", "book", "rocket", "bulb"] as const;
export type EmojiName = (typeof emojiNames)[number];

export const emojiLabels: Record<EmojiName, string> = {
  smile: "ยิ้ม", laugh: "ขำ", love: "รักเลย", wow: "ว้าว", sad: "เศร้า", angry: "โกรธ", think: "สงสัย",
  clap: "ปรบมือ", fire: "ไฟลุก", trophy: "ถ้วยรางวัล", party: "ฉลอง", star: "ดาว", check: "เรียบร้อย",
  tired: "เหนื่อย", sleepy: "ง่วง", focus: "ตั้งใจ", book: "หนังสือ", rocket: "จรวด", bulb: "ปิ๊งไอเดีย",
};

export interface AnimatedEmojiProps {
  name: EmojiName;
  /** Size in px (or any CSS length). */
  size?: number | string;
  /** loop: always moving gently · hover: plays when the pointer is over it or its button · once: plays on mount · none: still. */
  play?: "loop" | "hover" | "once" | "none";
  /** Bump to play the full story again (e.g. after a tap). */
  replayKey?: number;
  /** Accessible name; defaults to the Thai label. Pass "" when a visible label already says it. */
  label?: string;
  className?: string;
}

const Face = ({ children }: { children?: React.ReactNode }) => (
  <>
    <circle cx="32" cy="33" r="27" className="em-face" />
    <ellipse cx="32" cy="50" rx="17" ry="7" className="em-face-shade" />
    {children}
  </>
);
const Eyes = () => (
  <g className="em-eyes">
    <ellipse cx="23" cy="27" rx="3.4" ry="4.4" className="em-ink" />
    <ellipse cx="41" cy="27" rx="3.4" ry="4.4" className="em-ink" />
  </g>
);
const Cheeks = () => (
  <g className="em-cheeks">
    <ellipse cx="16" cy="37" rx="4.5" ry="2.8" />
    <ellipse cx="48" cy="37" rx="4.5" ry="2.8" />
  </g>
);
const heart = (x: number, y: number, s: number) => `M${x} ${y + 3 * s}c-${4 * s}-${3 * s}-${7 * s}-${5.5 * s}-${7 * s}-${8.5 * s}a${3.5 * s} ${3.5 * s} 0 0 1 ${7 * s}-${1.5 * s}a${3.5 * s} ${3.5 * s} 0 0 1 ${7 * s} ${1.5 * s}c0 ${3 * s}-${3 * s} ${5.5 * s}-${7 * s} ${8.5 * s}z`;

function Art({ name }: { name: EmojiName }) {
  switch (name) {
    case "smile":
      return (
        <Face>
          <Eyes />
          <Cheeks />
          <path d="M20 38c4 7 20 7 24 0" className="em-stroke em-mouth" />
        </Face>
      );
    case "laugh":
      return (
        <g className="em-shake">
          <Face>
            <path d="M17 27l6-4 6 4M35 27l6-4 6 4" className="em-stroke" />
            <path d="M17 36h30c0 9-7 14-15 14s-15-5-15-14z" className="em-ink" />
            <path d="M24 46c4-3 12-3 16 0-2 3-5 4-8 4s-6-1-8-4z" className="em-tongue" />
            <path d="M10 28c-3 2-5 6-4 9 3 0 6-3 6-6M54 28c3 2 5 6 4 9-3 0-6-3-6-6" className="em-tear em-tear-fly" />
          </Face>
        </g>
      );
    case "love":
      return (
        <Face>
          <path d={heart(23, 24, 1)} className="em-heart em-beat" />
          <path d={heart(41, 24, 1)} className="em-heart em-beat em-beat-2" />
          <path d="M22 40c4 6 16 6 20 0" className="em-stroke" />
          <path d={heart(50, 9, 0.6)} className="em-heart em-float" />
        </Face>
      );
    case "wow":
      return (
        <Face>
          <g className="em-brows"><path d="M17 18q6-4 11 0M36 18q6-4 11 0" className="em-stroke" /></g>
          <g className="em-widen">
            <circle cx="23" cy="28" r="5" className="em-white" />
            <circle cx="41" cy="28" r="5" className="em-white" />
            <circle cx="23" cy="28" r="2.6" className="em-ink" />
            <circle cx="41" cy="28" r="2.6" className="em-ink" />
          </g>
          <ellipse cx="32" cy="44" rx="5" ry="6.5" className="em-ink em-gasp" />
        </Face>
      );
    case "sad":
      return (
        <Face>
          <path d="M17 21l8 3M47 21l-8 3" className="em-stroke" />
          <Eyes />
          <path d="M22 45c4-5 16-5 20 0" className="em-stroke" />
          <path d="M42 31c-2 3-3 5-3 6.5a3 3 0 0 0 6 0c0-1.5-1-3.5-3-6.5z" className="em-tear em-tear-run" />
        </Face>
      );
    case "angry":
      return (
        <g className="em-shake-hard">
          <circle cx="32" cy="33" r="27" className="em-face" />
          <circle cx="32" cy="33" r="27" className="em-flush" />
          <path d="M16 20l11 5M48 20l-11 5" className="em-stroke em-stroke-thick" />
          <ellipse cx="23" cy="30" rx="3" ry="3.4" className="em-ink" />
          <ellipse cx="41" cy="30" rx="3" ry="3.4" className="em-ink" />
          <path d="M22 46c4-4 16-4 20 0" className="em-stroke em-stroke-thick" />
          <g className="em-steam"><path d="M8 14c-2-3 2-4 0-7M56 14c2-3-2-4 0-7" className="em-stroke em-steam-line" /></g>
        </g>
      );
    case "think":
      return (
        <Face>
          <path d="M17 21q5-3 10 0M37 19l10-2" className="em-stroke" />
          <g className="em-look"><ellipse cx="23" cy="27" rx="3.2" ry="4" className="em-ink" /><ellipse cx="41" cy="26" rx="3.2" ry="4" className="em-ink" /></g>
          <path d="M24 43h14" className="em-stroke" />
          <g className="em-dots"><circle cx="48" cy="9" r="2" /><circle cx="54" cy="6" r="2.4" /><circle cx="60" cy="3" r="2.8" /></g>
        </Face>
      );
    case "clap":
      return (
        <g>
          <g className="em-spark"><path d="M32 4v6M18 9l3 5M46 9l-3 5" className="em-stroke em-spark-line" /></g>
          <g className="em-hand-l"><rect x="13" y="20" width="18" height="34" rx="9" className="em-face" /><path d="M18 24v10M23 22v12M28 24v10" className="em-stroke em-crease" /></g>
          <g className="em-hand-r"><rect x="33" y="20" width="18" height="34" rx="9" className="em-face" /><path d="M36 24v10M41 22v12M46 24v10" className="em-stroke em-crease" /></g>
        </g>
      );
    case "fire":
      return (
        <g className="em-flicker">
          <path d="M32 4c4 10 18 16 18 32a18 18 0 0 1-36 0c0-8 4-13 8-16 0 6 3 9 6 9-3-9 1-18 4-25z" className="em-flame-out" />
          <path d="M32 26c2 6 10 9 10 17a10 10 0 0 1-20 0c0-4 2-7 4-8 0 3 2 5 3 5-1-5 1-10 3-14z" className="em-flame-in" />
        </g>
      );
    case "trophy":
      return (
        <g>
          <path d="M20 8h24v12a12 12 0 0 1-24 0z" className="em-gold" />
          <path d="M20 12h-7a7 7 0 0 0 9 10M44 12h7a7 7 0 0 1-9 10" className="em-stroke em-gold-line" />
          <path d="M29 32h6v9h-6z" className="em-gold-dark" />
          <rect x="20" y="41" width="24" height="7" rx="2" className="em-gold-dark" />
          <rect x="16" y="48" width="32" height="8" rx="2" className="em-base" />
          <path d="M26 10l5 20" className="em-shine" />
          <path d="M50 4l1.5 3 3 1.5-3 1.5L50 13l-1.5-3-3-1.5 3-1.5z" className="em-twinkle" />
        </g>
      );
    case "party":
      return (
        <g>
          <path d="M10 56l12-32 18 18z" className="em-cone" />
          <path d="M16 40l8 8M19 32l13 13" className="em-stroke em-cone-line" />
          <g className="em-burst">
            <rect x="40" y="10" width="5" height="5" rx="1" className="em-c1" />
            <circle cx="52" cy="22" r="3" className="em-c2" />
            <rect x="30" y="6" width="4" height="7" rx="1" className="em-c3" />
            <circle cx="56" cy="36" r="2.5" className="em-c1" />
            <path d="M44 28q4-6 10-4" className="em-stroke em-c-ribbon" />
          </g>
        </g>
      );
    case "star":
      return <path d="M32 5l8 17 18.5 2.3-13.6 12.8 3.6 18.4L32 46.4 15.5 55.5l3.6-18.4L5.5 24.3 24 22z" className="em-gold em-twirl" />;
    case "tired":
      return (
        <Face>
          <path d="M16 26q7 4 13 0M35 26q6 4 13 0" className="em-stroke em-droop" />
          <path d="M22 44q10-5 20 0" className="em-stroke" />
          <path d="M51 14c-2 3-3 5-3 6.5a3 3 0 0 0 6 0c0-1.5-1-3.5-3-6.5z" className="em-tear em-sweat" />
        </Face>
      );
    case "sleepy":
      return (
        <g className="em-nod">
          <Face>
            <path d="M17 28q6 3 11 0M36 28q6 3 11 0" className="em-stroke" />
            <ellipse cx="32" cy="43" rx="3.5" ry="2.6" className="em-ink em-snore" />
          </Face>
          <g className="em-zs">
            <path d="M44 6h6l-6 6h6" className="em-stroke em-z" />
            <path d="M53 0h4l-4 4h4" className="em-stroke em-z em-z-2" />
          </g>
        </g>
      );
    case "focus":
      return (
        <Face>
          <path d="M16 20l11 4M48 20l-11 4" className="em-stroke em-stroke-thick" />
          <g className="em-narrow">
            <ellipse cx="23" cy="29" rx="3.4" ry="3.6" className="em-ink" />
            <ellipse cx="41" cy="29" rx="3.4" ry="3.6" className="em-ink" />
          </g>
          <path d="M24 43h16" className="em-stroke em-stroke-thick" />
          <path d="M54 8l1.4 2.8 2.8 1.4-2.8 1.4L54 16.4l-1.4-2.8-2.8-1.4 2.8-1.4z" className="em-twinkle em-glint" />
        </Face>
      );
    case "book":
      return (
        <g>
          <path d="M6 16q13-5 26 2v38q-13-7-26-2z" className="em-page-l" />
          <path d="M58 16q-13-5-26 2v38q13-7 26-2z" className="em-page-r" />
          <path d="M32 18v38" className="em-stroke em-spine" />
          <path d="M32 18q13-7 24-2v38q-11-5-24 2z" className="em-page-flip" />
          <path d="M11 26q8-2 15 1M11 33q8-2 15 1M38 27q8-3 15-1M38 34q8-3 15-1" className="em-stroke em-lines" />
        </g>
      );
    case "rocket":
      return (
        <g className="em-rumble">
          <path d="M26 46l-7 9 2-12zM38 46l7 9-2-12z" className="em-fin" />
          <path d="M32 4c9 7 12 18 10 34l-4 9H26l-4-9C20 22 23 11 32 4z" className="em-hull" />
          <circle cx="32" cy="24" r="5" className="em-window" />
          <circle cx="32" cy="24" r="2.4" className="em-window-in" />
          <path d="M27 48c0 6 2 10 5 13 3-3 5-7 5-13z" className="em-flame-out em-thrust" />
          <path d="M29.5 48c0 4 1 6 2.5 8 1.5-2 2.5-4 2.5-8z" className="em-flame-in em-thrust" />
        </g>
      );
    case "bulb":
      return (
        <g>
          <g className="em-rays"><path d="M32 2v6M11 11l4 4M53 11l-4 4M4 30h6M54 30h6" className="em-stroke em-ray" /></g>
          <path d="M32 10a18 18 0 0 0-10 33c2 2 3 4 3 7h14c0-3 1-5 3-7a18 18 0 0 0-10-33z" className="em-glass" />
          <path d="M27 36l5-7 5 7" className="em-stroke em-filament" />
          <rect x="25" y="50" width="14" height="5" rx="1.5" className="em-cap" />
          <rect x="27" y="55" width="10" height="4" rx="1.5" className="em-cap" />
        </g>
      );
    case "check":
      return (
        <g>
          <circle cx="32" cy="32" r="27" className="em-ok" />
          <path d="M19 33l9 9 17-19" className="em-stroke em-check" pathLength={1} />
        </g>
      );
  }
}

export function AnimatedEmoji({ name, size = 40, play = "hover", replayKey = 0, label, className }: AnimatedEmojiProps) {
  const text = label ?? emojiLabels[name];
  return (
    <svg
      key={replayKey}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={text ? "img" : undefined}
      aria-label={text || undefined}
      aria-hidden={text ? undefined : true}
      data-play={play}
      data-replay={replayKey > 0 || undefined}
      className={cn("em", `em-${name}`, className)}
    >
      <g className="em-body">
        <Art name={name} />
      </g>
    </svg>
  );
}
