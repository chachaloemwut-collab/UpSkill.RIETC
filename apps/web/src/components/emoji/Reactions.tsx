"use client";
import * as React from "react";
import { RollingNumber, flyTo } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { haptic, springs } from "@/components/buttons/physics";
import { useSprings, useTimers } from "@/components/buttons/shared";
import { AnimatedEmoji, emojiLabels, type EmojiName } from "./AnimatedEmoji";
import "./emoji.css";

export interface ReactionPickerProps {
  reactions?: EmojiName[];
  value?: EmojiName | null;
  defaultValue?: EmojiName | null;
  onValueChange?: (v: EmojiName | null) => void;
  /** Count shown in the button (the picker adds or removes the person's own reaction when uncontrolled). */
  count?: number;
  label?: string;
  className?: string;
}

/**
 * รู้สึกอย่างไร: press (or hold on a phone) and the faces spring up one after another. Sliding a finger or pointer
 * along them makes the one underneath grow, like a dock. Letting go on a face picks it: it flies back into the
 * button and plays its story, and the count rolls. Keyboard: Enter opens, arrows move, Enter picks, Esc closes.
 */
export function ReactionPicker({ reactions = ["love", "laugh", "wow", "sad", "angry", "clap"], value, defaultValue = null, onValueChange, count, label = "แสดงความรู้สึก", className }: ReactionPickerProps) {
  const [inner, setInner] = React.useState<EmojiName | null>(defaultValue);
  const current = value === undefined ? inner : value;
  const [open, setOpen] = React.useState(false);
  const [focus, setFocus] = React.useState(0);
  const [replay, setReplay] = React.useState(0);
  const tray = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const held = React.useRef(false);
  const springs$ = useSprings();
  const later = useTimers();
  const shown = count === undefined ? undefined : count + (value === undefined ? Number(!!inner) - Number(!!defaultValue) : 0);

  const choose = async (name: EmojiName | null, from?: Element | null) => {
    setOpen(false);
    const target = button.current?.querySelector(".rp-current");
    if (name && from && target) await flyTo(from, target, { duration: 520 });
    if (value === undefined) setInner(name);
    onValueChange?.(name);
    if (name) {
      setReplay((n) => n + 1);
      haptic(14);
      const b = button.current;
      if (b) springs$.run("s", 1, 1, (s) => (b.style.scale = String(s)), { ...springs.bouncy, velocity: 2.5 });
    }
  };

  // Magnify the face under the pointer and its neighbours a little.
  const magnify = (clientX: number) => {
    const items = tray.current?.querySelectorAll<HTMLElement>(".rp-item");
    items?.forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(clientX - (r.left + r.width / 2)) / r.width;
      el.style.setProperty("--mag", String(Math.max(0, 1 - d * 0.6)));
    });
  };
  const itemAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>(".rp-item");

  React.useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!tray.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  return (
    <div className={cn("rp", className)} data-open={open || undefined}>
      <div
        ref={tray}
        role="listbox"
        aria-label={label}
        aria-hidden={!open || undefined}
        className="rp-tray"
        onPointerMove={(e) => magnify(e.clientX)}
        onPointerLeave={() => tray.current?.querySelectorAll<HTMLElement>(".rp-item").forEach((el) => el.style.setProperty("--mag", "0"))}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            button.current?.focus();
          }
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const n = (focus + (e.key === "ArrowRight" ? 1 : -1) + reactions.length) % reactions.length;
            setFocus(n);
            tray.current?.querySelectorAll<HTMLElement>(".rp-item")[n]?.focus();
          }
        }}
      >
        {reactions.map((r, i) => (
          <button
            key={r}
            type="button"
            role="option"
            aria-selected={current === r}
            tabIndex={open ? (i === focus ? 0 : -1) : -1}
            className="rp-item"
            style={{ "--i": i } as React.CSSProperties}
            title={emojiLabels[r]}
            onClick={(e) => choose(current === r ? null : r, e.currentTarget.querySelector("svg"))}
          >
            <AnimatedEmoji name={r} size={36} play="hover" />
            <span className="rp-tip" aria-hidden>{emojiLabels[r]}</span>
          </button>
        ))}
      </div>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={current ? `${label}: ${emojiLabels[current]}` : label}
        className="rp-button"
        data-on={current || undefined}
        onPointerDown={(e) => {
          held.current = false;
          if (e.pointerType !== "mouse")
            later("hold", () => {
              held.current = true;
              haptic(8);
              setOpen(true);
            }, 260);
        }}
        onPointerUp={(e) => {
          later("hold", () => {}, 0);
          if (!held.current) return;
          // Long press on a phone: lifting the finger over a face picks it.
          const hit = itemAt(e.clientX, e.clientY);
          const items = Array.from(tray.current?.querySelectorAll<HTMLElement>(".rp-item") ?? []);
          const name = hit ? reactions[items.indexOf(hit)] : undefined;
          if (name) choose(name, hit?.querySelector("svg"));
        }}
        onPointerMove={(e) => {
          if (open && e.pointerType !== "mouse") magnify(e.clientX);
        }}
        onClick={() => {
          if (held.current) {
            held.current = false;
            return;
          }
          const start = Math.max(0, current ? reactions.indexOf(current) : 0);
          setOpen((o) => !o);
          setFocus(start);
          later("focus", () => tray.current?.querySelectorAll<HTMLElement>(".rp-item")[start]?.focus(), 120);
        }}
      >
        <span className="rp-current">
          {current ? <AnimatedEmoji name={current} size={24} play="once" replayKey={replay} label="" /> : <AnimatedEmoji name="smile" size={24} play="hover" label="" />}
        </span>
        <span>{current ? emojiLabels[current] : "รู้สึกอย่างไร"}</span>
        {shown !== undefined && <RollingNumber value={shown} className="rp-count" />}
      </button>
    </div>
  );
}

export interface EmojiRatingProps {
  name?: string;
  /** Question above the faces, e.g. "บทเรียนนี้เป็นอย่างไร". */
  label: string;
  defaultValue?: number;
  onValueChange?: (v: number) => void;
  className?: string;
}

const SCALE: { face: EmojiName; text: string }[] = [
  { face: "angry", text: "แย่มาก" },
  { face: "sad", text: "ไม่ค่อยดี" },
  { face: "think", text: "พอใช้" },
  { face: "smile", text: "ดี" },
  { face: "love", text: "ดีมาก" },
];

/**
 * ให้คะแนนด้วยหน้า: five faces from แย่มาก to ดีมาก. The chosen face jumps forward and plays its story while the others
 * step back and fade a little; the word for the choice slides in underneath. It is a radio group, so arrow keys work.
 */
export function EmojiRating({ name = "rating", label, defaultValue = 0, onValueChange, className }: EmojiRatingProps) {
  const [v, setV] = React.useState(defaultValue);
  const [replay, setReplay] = React.useState(0);
  const group = React.useId();
  return (
    <fieldset className={cn("er", className)} data-chosen={v || undefined}>
      <legend className="er-label">{label}</legend>
      <div className="er-row">
        {SCALE.map((s, i) => (
          <label key={s.face} className="er-face" data-on={v === i + 1 || undefined}>
            <input
              type="radio"
              name={name}
              value={i + 1}
              checked={v === i + 1}
              onChange={() => {
                setV(i + 1);
                setReplay((n) => n + 1);
                haptic(10);
                onValueChange?.(i + 1);
              }}
              aria-describedby={`${group}-${i}`}
            />
            <AnimatedEmoji name={s.face} size={44} play={v === i + 1 ? "once" : "hover"} replayKey={v === i + 1 ? replay : 0} label={s.text} />
            <span id={`${group}-${i}`} className="sr-only">{s.text}</span>
          </label>
        ))}
      </div>
      <p className="er-word" aria-live="polite" key={v}>{v ? SCALE[v - 1]?.text : "แตะหน้าที่ตรงกับความรู้สึก"}</p>
    </fieldset>
  );
}
