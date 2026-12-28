"use client";
import * as React from "react";
import { animateOut } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { haptic, shakeX, springs } from "@/components/buttons/physics";
import { useSprings } from "@/components/buttons/shared";
import "./forms.css";

/* ---------- File drop zone ---------- */
export interface DroppedFile {
  id: string;
  file: File;
  progress: number;
  state: "uploading" | "done" | "failed";
  error?: string;
}
export interface FileDropZoneProps {
  /** e.g. ".pdf,image/*" */
  accept?: string;
  maxSizeMb?: number;
  multiple?: boolean;
  /** Uploads one file; call report(0..1) as it goes. Throw to mark it failed. */
  onUpload: (file: File, report: (p: number) => void) => Promise<void>;
  onFilesChange?: (files: DroppedFile[]) => void;
  label?: string;
  className?: string;
}

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const accepts = (file: File, accept?: string) =>
  !accept || accept.split(",").map((a) => a.trim().toLowerCase()).some((a) => (a.startsWith(".") ? file.name.toLowerCase().endsWith(a) : a.endsWith("/*") ? file.type.startsWith(a.slice(0, -1)) : file.type === a));

/**
 * กล่องวางไฟล์: the box breathes when a file is dragged over it and leans toward the pointer. Each dropped file lands
 * as a card that drops in from above, with its own progress bar and a tick when done. A file of the wrong type or
 * too big bounces off with a shake and a reason. Tapping the box opens the file picker as usual.
 */
export function FileDropZone({ accept, maxSizeMb = 10, multiple = true, onUpload, onFilesChange, label = "ลากไฟล์มาวาง หรือแตะเพื่อเลือกไฟล์", className }: FileDropZoneProps) {
  const [files, setFiles] = React.useState<DroppedFile[]>([]);
  const [over, setOver] = React.useState(false);
  const [problem, setProblem] = React.useState("");
  const zone = React.useRef<HTMLLabelElement>(null);
  const latest = React.useRef(files);
  const update = (fn: (fs: DroppedFile[]) => DroppedFile[]) => {
    latest.current = fn(latest.current);
    setFiles(latest.current);
    onFilesChange?.(latest.current);
  };

  const take = (list: FileList | null) => {
    if (!list?.length) return;
    const picked = Array.from(list).slice(0, multiple ? undefined : 1);
    const bad = picked.find((f) => !accepts(f, accept) || f.size > maxSizeMb * 1024 * 1024);
    if (bad) {
      setProblem(!accepts(bad, accept) ? `ไฟล์ ${bad.name} เป็นชนิดที่ไม่รับ` : `ไฟล์ ${bad.name} ใหญ่เกิน ${maxSizeMb} MB`);
      haptic(30);
      shakeX(zone.current);
    } else setProblem("");
    const good = picked.filter((f) => f !== bad && accepts(f, accept) && f.size <= maxSizeMb * 1024 * 1024);
    const added = good.map((file) => ({ id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`, file, progress: 0, state: "uploading" as const }));
    if (!added.length) return;
    update((fs) => (multiple ? [...fs, ...added] : added));
    haptic(10);
    for (const f of added) {
      onUpload(f.file, (p) => update((fs) => fs.map((x) => (x.id === f.id ? { ...x, progress: Math.max(x.progress, Math.min(1, p)) } : x))))
        .then(() => update((fs) => fs.map((x) => (x.id === f.id ? { ...x, progress: 1, state: "done" } : x))))
        .catch((e: unknown) => update((fs) => fs.map((x) => (x.id === f.id ? { ...x, state: "failed", error: e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ" } : x))));
    }
  };

  return (
    <div className={cn("fdz", className)}>
      <label
        ref={zone}
        className="fdz-zone"
        data-over={over || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          if (!over) setOver(true);
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--lx", `${((e.clientX - r.left) / r.width - 0.5) * 6}deg`);
          e.currentTarget.style.setProperty("--ly", `${((e.clientY - r.top) / r.height - 0.5) * -6}deg`);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        }}
      >
        <input type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => { take(e.currentTarget.files); e.currentTarget.value = ""; }} />
        <svg viewBox="0 0 24 24" aria-hidden className="fdz-icon" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8" />
          <path className="fdz-arrow" d="M12 21v-9M8.5 15.5 12 12l3.5 3.5" />
        </svg>
        <span className="fdz-label">{over ? "ปล่อยไฟล์ได้เลย" : label}</span>
        <span className="fdz-hint">{accept ? `รับ ${accept.replace(/,/g, " ")} · ` : ""}ไม่เกิน {maxSizeMb} MB</span>
      </label>
      {problem && <p className="mf-msg fdz-problem" role="alert">{problem}</p>}
      <ul className="fdz-list">
        {files.map((f, i) => (
          <li key={f.id} className="fdz-file" data-state={f.state} style={{ "--i": i } as React.CSSProperties}>
            <span className="fdz-name">{f.file.name}</span>
            <span className="fdz-size">{f.state === "failed" ? f.error : f.state === "done" ? "เสร็จแล้ว" : `${Math.round(f.progress * 100)}% · ${kb(f.file.size)}`}</span>
            <span className="fdz-progress" aria-hidden style={{ "--p": f.progress } as React.CSSProperties} />
            <button
              type="button"
              className="fdz-remove"
              aria-label={`เอา ${f.file.name} ออก`}
              onClick={(e) => animateOut(e.currentTarget.closest("li"), () => update((fs) => fs.filter((x) => x.id !== f.id)))}
            >
              <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Textarea with a counting ring ---------- */
export interface CountTextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "maxLength"> {
  label: string;
  max: number;
}

/**
 * ข้อความพร้อมวงนับ: a small ring fills as the text grows, turns orange near the limit and red past it, and the box
 * grows with the text instead of scrolling. Going past the limit gives one shake and shows how many letters to cut.
 */
export function CountTextarea({ label, max, className, onChange, defaultValue, value, id, ...props }: CountTextareaProps) {
  const auto = React.useId();
  const fieldId = id ?? auto;
  const [len, setLen] = React.useState(String(value ?? defaultValue ?? "").length);
  const box = React.useRef<HTMLDivElement>(null);
  const over = len > max;
  const near = !over && len >= max * 0.9;
  return (
    <div ref={box} className={cn("cta", className)} data-state={over ? "over" : near ? "near" : undefined}>
      <label htmlFor={fieldId} className="cta-label">{label}</label>
      <textarea
        id={fieldId}
        className="cta-input"
        value={value}
        defaultValue={defaultValue}
        aria-describedby={`${fieldId}-count`}
        aria-invalid={over || undefined}
        onChange={(e) => {
          const n = e.currentTarget.value.length;
          if (n > max && len <= max) {
            shakeX(box.current, 260);
            haptic(20);
          }
          setLen(n);
          e.currentTarget.style.height = "auto";
          e.currentTarget.style.height = `${e.currentTarget.scrollHeight + 2}px`;
          onChange?.(e);
        }}
        {...props}
      />
      <span id={`${fieldId}-count`} className="cta-count" aria-live="polite">
        <svg viewBox="0 0 20 20" aria-hidden>
          <circle cx="10" cy="10" r="8" className="cta-track" />
          <circle cx="10" cy="10" r="8" pathLength={100} className="cta-bar" style={{ strokeDashoffset: 100 - Math.min(1, len / max) * 100 }} />
        </svg>
        {over ? `เกิน ${len - max} ตัวอักษร` : near ? `เหลือ ${max - len}` : `${len}/${max}`}
      </span>
    </div>
  );
}

/* ---------- Search that expands ---------- */
export interface SearchExpandProps {
  onSearch?: (q: string) => void;
  placeholder?: string;
  /** Width when open, in px. */
  width?: number;
  className?: string;
}

/**
 * ค้นหา: a round magnifier button that stretches into a search box on a spring, with the cursor already in it.
 * Esc or emptying it and leaving folds it back. Results are up to the page; this only gives `onSearch` the text.
 */
export function SearchExpand({ onSearch, placeholder = "ค้นหาคอร์ส บทเรียน…", width = 280, className }: SearchExpandProps) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const wrap = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const springs$ = useSprings();
  const w = React.useRef(44);
  const toggle = (next: boolean) => {
    const el = wrap.current;
    if (!el) return;
    springs$.run("w", w.current, next ? width : 44, (v) => { w.current = v; el.style.width = `${v}px`; }, springs.snappy);
    setOpen(next);
    if (next) requestAnimationFrame(() => input.current?.focus());
  };
  return (
    <div ref={wrap} role="search" className={cn("sx", className)} data-open={open || undefined}>
      <button type="button" className="sx-btn" aria-label={open ? "ค้นหา" : "เปิดช่องค้นหา"} aria-expanded={open} onClick={() => (open ? onSearch?.(q) : toggle(true))}>
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" className="sx-handle" /></svg>
      </button>
      <input
        ref={input}
        type="search"
        className="sx-input"
        value={q}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open || undefined}
        aria-label="คำค้นหา"
        placeholder={placeholder}
        onChange={(e) => {
          setQ(e.currentTarget.value);
          onSearch?.(e.currentTarget.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setQ("");
            onSearch?.("");
            toggle(false);
          }
        }}
        onBlur={() => !q && toggle(false)}
      />
    </div>
  );
}
