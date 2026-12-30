"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, FileDown, FileText, HelpCircle, ListChecks, RotateCcw, Type, XCircle } from "lucide-react";
import { AnimatedEmoji } from "@/components/emoji";
import { haptic, shakeX } from "@/components/buttons/physics";
import { cn } from "@/lib/utils";
import "./study.css";

/* ---------- QuickCheckCard (in-lesson interactive checkpoint quiz) ---------- */
export interface QuickCheckChoice {
  id: string;
  label: string;
}

export interface QuickCheckCardProps {
  question: string;
  choices: QuickCheckChoice[];
  correctId: string;
  explanation: string;
  /** Instructor/author preview mode: allows peeking at the answer key and resetting attempts freely. */
  previewMode?: boolean;
  onResult?: (passed: boolean) => void;
  className?: string;
}

/** Tactile mobile-first mini quiz checkpoint right inside a lesson. */
export function QuickCheckCard({ question, choices, correctId, explanation, previewMode = false, onResult, className }: QuickCheckCardProps) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const [showKey, setShowKey] = React.useState(false);
  const [confidence, setConfidence] = React.useState<string>("พอเข้าใจ");
  const cardRef = React.useRef<HTMLElement | null>(null);

  const answered = picked !== null;
  const correct = picked === correctId;

  const choose = (id: string) => {
    setPicked(id);
    const ok = id === correctId;
    haptic(ok ? 12 : 24);
    if (!ok && cardRef.current) shakeX(cardRef.current, 6);
    onResult?.(ok);
  };

  return (
    <section ref={cardRef} className={cn("stu-card", className)} aria-label="คำถามทบทวนระหว่างเรียน">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-primary shrink-0" aria-hidden />
          <h3 className="text-sm font-semibold">
            {previewMode ? "ทดลองตอบคำถาม (โหมดครู)" : "เช็กความเข้าใจระหว่างบทเรียน"}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {previewMode && (
            <>
              <button
                type="button"
                className="stu-tag-pill"
                aria-pressed={showKey}
                onClick={() => setShowKey((v) => !v)}
              >
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" aria-hidden /> {showKey ? "ซ่อนเฉลย" : "ดูเฉลย"}
                </span>
              </button>
              {answered && (
                <button
                  type="button"
                  className="stu-tag-pill"
                  onClick={() => setPicked(null)}
                >
                  <span className="inline-flex items-center gap-1">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden /> ล้างคำตอบ
                  </span>
                </button>
              )}
            </>
          )}
          {answered && (
            <AnimatedEmoji name={correct ? "party" : "bulb"} size={28} play="once" />
          )}
        </div>
      </div>

      <p className="text-sm font-medium leading-relaxed">{question}</p>

      <div className="grid gap-2">
        {choices.map((c) => {
          const isPicked = picked === c.id;
          const highlightKey = previewMode && showKey && c.id === correctId;
          const state = highlightKey
            ? "correct"
            : !answered
              ? "idle"
              : c.id === correctId
                ? "correct"
                : isPicked
                  ? "wrong"
                  : "idle";
          return (
            <button
              key={c.id}
              type="button"
              className="stu-choice"
              data-state={state}
              onClick={() => choose(c.id)}
            >
              <span className="shrink-0">
                {state === "correct" ? (
                  <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" aria-hidden />
                ) : state === "wrong" ? (
                  <XCircle className="h-4 w-4 text-destructive" aria-hidden />
                ) : (
                  <span className="inline-block h-4 w-4 rounded-full border-2 border-muted-foreground/40" aria-hidden />
                )}
              </span>
              <span className="flex-1">{c.label}</span>
              {highlightKey && (
                <span className="shrink-0 rounded-full bg-[hsl(var(--success)/0.16)] px-2 py-0.5 text-[11px] font-semibold text-[hsl(var(--success))]">
                  เฉลย
                </span>
              )}
            </button>
          );
        })}
      </div>

      {(answered || (previewMode && showKey)) && (
        <div className="rounded-xl border bg-muted/40 p-3 text-xs leading-relaxed">
          <p className="font-semibold">
            {answered
              ? correct
                ? previewMode
                  ? "ตอบถูก (ไม่บันทึกคะแนนจริง)"
                  : "ถูกต้อง!"
                : "ลองทบทวนคำอธิบายด้านล่าง"
              : "คำอธิบายเฉลยสำหรับผู้สอน"}
          </p>
          <p className="mt-1 text-muted-foreground">{explanation}</p>
          {answered && !previewMode && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="stu-tag-row" role="group" aria-label="ระดับความเข้าใจของคุณ">
                {["มั่นใจมาก", "พอเข้าใจ", "ต้องทบทวน"].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className="stu-tag-pill"
                    aria-pressed={confidence === lvl}
                    onClick={() => setConfidence(lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {!correct && (
                <button
                  type="button"
                  onClick={() => setPicked(null)}
                  className="text-xs font-semibold text-primary underline"
                >
                  ลองตอบใหม่
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* ---------- StudyChecklist (trainee readiness checklist) ---------- */
export interface ChecklistItem {
  id: string;
  label: string;
  hint?: string;
  done: boolean;
}

export interface StudyChecklistProps {
  title?: string;
  items: ChecklistItem[];
  onToggle: (id: string) => void;
  className?: string;
}

/** Interactive trainee checklist (watch target, notes, quiz, certificate name verification). */
export function StudyChecklist({ title = "รายการเตรียมพร้อมรับวุฒิบัตร", items, onToggle, className }: StudyChecklistProps) {
  const doneCount = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <section className={cn("stu-card", className)} aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-primary" aria-hidden />
          <h3 className="text-sm font-semibold">{title}</h3>
        </div>
        <span className="text-xs font-semibold text-primary tabular-nums">{pct}%</span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-[hsl(var(--success))] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="grid gap-2 p-0 m-0 list-none">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="stu-check-row"
              data-done={item.done}
              aria-pressed={item.done}
              onClick={() => {
                haptic(8);
                onToggle(item.id);
              }}
            >
              <span className="stu-check-box" aria-hidden>
                {item.done && <Check className="h-3.5 w-3.5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-medium", item.done && "line-through text-muted-foreground")}>
                  {item.label}
                </span>
                {item.hint && <span className="block text-xs text-muted-foreground">{item.hint}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- ResourceShelf (mobile handout & worksheet list) ---------- */
export interface StudyResource {
  id: string;
  title: string;
  kind: string;
  sizeLabel: string;
}

export interface ResourceShelfProps {
  resources: StudyResource[];
  onDownload: (resource: StudyResource) => void;
  className?: string;
}

export function ResourceShelf({ resources, onDownload, className }: ResourceShelfProps) {
  return (
    <section className={cn("stu-card", className)} aria-label="เอกสารประกอบการเรียน">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-primary" aria-hidden />
        <h3 className="text-sm font-semibold">เอกสารประกอบและใบงาน</h3>
      </div>

      <ul className="grid gap-2 p-0 m-0 list-none">
        {resources.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              className="stu-chapter"
              onClick={() => {
                haptic(10);
                onDownload(r);
              }}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                <FileDown className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{r.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {r.kind} · {r.sizeLabel}
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold text-primary">ดาวน์โหลด</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- ReaderScaleControl (comfortable mobile reading size toggle) ---------- */
export type ReaderScale = "normal" | "large" | "xlarge";

export interface ReaderScaleControlProps {
  value: ReaderScale;
  onChange: (scale: ReaderScale) => void;
  className?: string;
}

export function ReaderScaleControl({ value, onChange, className }: ReaderScaleControlProps) {
  const options: { id: ReaderScale; label: string }[] = [
    { id: "normal", label: "ก ปกติ" },
    { id: "large", label: "ก+ ใหญ่" },
    { id: "xlarge", label: "ก++ ใหญ่มาก" },
  ];
  return (
    <div className={cn("inline-flex flex-wrap items-center gap-1.5", className)} role="group" aria-label="ขนาดตัวอักษรเนื้อหาเรียน">
      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground mr-1">
        <Type className="h-3.5 w-3.5" aria-hidden /> ขนาดอักษร
      </span>
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className="stu-tag-pill"
          aria-pressed={value === opt.id}
          onClick={() => {
            haptic(6);
            onChange(opt.id);
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- LessonMobileDock (thumb-friendly bottom navigation for phones) ---------- */
export interface LessonMobileDockProps {
  prevLabel?: string;
  nextLabel?: string;
  centerLabel: string;
  canPrev?: boolean;
  canNext?: boolean;
  fixed?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onOpenOutline?: () => void;
  className?: string;
}

/** Sticky/inline thumb-zone bottom bar on phones for switching lessons or opening the outline sheet. */
export function LessonMobileDock({
  prevLabel = "ก่อนหน้า",
  nextLabel = "บทถัดไป",
  centerLabel,
  canPrev = true,
  canNext = true,
  fixed = false,
  onPrev,
  onNext,
  onOpenOutline,
  className,
}: LessonMobileDockProps) {
  return (
    <nav aria-label="แถบเปลี่ยนบทเรียน" className={cn("stu-mobile-dock", className)} data-fixed={fixed}>
      <button
        type="button"
        className="stu-icon-btn"
        disabled={!canPrev}
        onClick={() => {
          haptic(8);
          onPrev?.();
        }}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        <span>{prevLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          haptic(8);
          onOpenOutline?.();
        }}
        className="min-h-11 truncate rounded-full px-3 text-center text-xs font-semibold text-foreground hover:bg-accent"
      >
        {centerLabel}
      </button>

      <button
        type="button"
        disabled={!canNext}
        onClick={() => {
          haptic(10);
          onNext?.();
        }}
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition active:scale-95 disabled:opacity-45"
      >
        <span>{nextLabel}</span>
        <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}
