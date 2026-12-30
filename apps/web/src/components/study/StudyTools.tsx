"use client";

import * as React from "react";
import { Bookmark, CheckCircle2, Lock, LockOpen, PlayCircle, Plus, Trash2 } from "lucide-react";
import { CopyButton } from "@/components/buttons";
import { haptic } from "@/components/buttons/physics";
import { cn } from "@/lib/utils";
import { formatVideoTime } from "./VideoStudyControls";
import "./study.css";

/* ---------- Timestamped StudyNotePad ---------- */
export type StudyNoteTag = "สำคัญ" | "ทบทวน" | "คำถาม";

export interface StudyNote {
  id: string;
  sec: number;
  tag: StudyNoteTag;
  text: string;
}

const NOTE_TAGS: StudyNoteTag[] = ["สำคัญ", "ทบทวน", "คำถาม"];

export interface StudyNotePadProps {
  currentSec: number;
  notes: StudyNote[];
  onAdd: (note: Omit<StudyNote, "id">) => void;
  onRemove?: (id: string) => void;
  onJump: (sec: number) => void;
  className?: string;
}

/** Mobile-friendly timestamped quick notepad: saves notes pinned to the exact video second. */
export function StudyNotePad({ currentSec, notes, onAdd, onRemove, onJump, className }: StudyNotePadProps) {
  const [text, setText] = React.useState("");
  const [tag, setTag] = React.useState<StudyNoteTag>("สำคัญ");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    haptic(10);
    onAdd({ sec: Math.floor(currentSec), tag, text: cleaned });
    setText("");
  };

  const exportText = notes
    .map((n) => `[${formatVideoTime(n.sec)}] (${n.tag}) ${n.text}`)
    .join("\n");

  return (
    <section className={cn("stu-card", className)} aria-label="สมุดจดบันทึกการเรียน">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bookmark className="h-4 w-4 text-primary" aria-hidden />
          <h3 className="text-sm font-semibold">จดโน้ตตามเวลาวิดีโอ ({notes.length})</h3>
        </div>
        {notes.length > 0 && (
          <CopyButton text={exportText} size="sm" variant="outline">
            คัดลอกทั้งหมด
          </CopyButton>
        )}
      </div>

      <form onSubmit={submit} className="grid gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="stu-tag-row" role="group" aria-label="ป้ายกำกับโน้ต">
            {NOTE_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                className="stu-tag-pill"
                aria-pressed={tag === t}
                onClick={() => setTag(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <span className="text-xs font-medium text-primary tabular-nums">
            ผูกเวลา {formatVideoTime(currentSec)}
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="จดประเด็นสำคัญหรือคำถามที่ต้องการทบทวน…"
            className="min-h-11 flex-1 rounded-xl border bg-background px-3.5 text-base focus-visible:outline-2 focus-visible:outline-ring"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition active:scale-95 disabled:opacity-45"
          >
            <Plus className="h-4 w-4" aria-hidden /> บันทึกโน้ต
          </button>
        </div>
      </form>

      {notes.length === 0 ? (
        <p className="text-xs text-muted-foreground">ยังไม่มีโน้ต — กดบันทึกเพื่อปักหมุดประเด็นสำคัญไว้กลับมากดฟังซ้ำได้ทันที</p>
      ) : (
        <ul className="grid gap-2 p-0 m-0 list-none">
          {notes.map((n) => (
            <li key={n.id} className="stu-note-item">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="stu-ts-chip"
                    onClick={() => {
                      haptic(8);
                      onJump(n.sec);
                    }}
                    title="ข้ามไปยังเวลานี้ในวิดีโอ"
                  >
                    <PlayCircle className="h-3.5 w-3.5" aria-hidden />
                    {formatVideoTime(n.sec)}
                  </button>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {n.tag}
                  </span>
                </div>
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(n.id)}
                    aria-label="ลบโน้ตนี้"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                )}
              </div>
              <p className="text-sm leading-relaxed">{n.text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- ChapterOutline ---------- */
export interface StudyChapter {
  id: string;
  order: number;
  title: string;
  durationSec: number;
  watchedPercent: number;
  status: "done" | "current" | "open" | "locked";
}

export interface ChapterOutlineProps {
  chapters: StudyChapter[];
  currentId: string;
  onSelect: (id: string) => void;
  /** Instructor/author preview unlocks sequentially-locked chapters for instant testing. */
  previewMode?: boolean;
  className?: string;
}

/** Touch-friendly lesson syllabus list with verified progress % and sequential lock states. */
export function ChapterOutline({ chapters, currentId, onSelect, previewMode = false, className }: ChapterOutlineProps) {
  const doneCount = chapters.filter((c) => c.status === "done").length;

  return (
    <section className={cn("stu-card", className)} aria-label="สารบัญบทเรียน">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">บทเรียนทั้งหมด</h3>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
          {previewMode ? "เปิดดูได้ทุกบท (โหมดครู)" : `จบแล้ว ${doneCount}/${chapters.length} บท`}
        </span>
      </div>

      <ol className="grid gap-2 p-0 m-0 list-none">
        {chapters.map((ch) => {
          const isCurrent = ch.id === currentId;
          const originallyLocked = ch.status === "locked";
          const locked = originallyLocked && !previewMode;
          return (
            <li key={ch.id}>
              <button
                type="button"
                className="stu-chapter"
                data-current={isCurrent}
                disabled={locked}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => {
                  haptic(8);
                  onSelect(ch.id);
                }}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">
                  {ch.status === "done" ? (
                    <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" aria-hidden />
                  ) : locked ? (
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                  ) : originallyLocked && previewMode ? (
                    <LockOpen className="h-3.5 w-3.5 text-[hsl(var(--warning))]" aria-hidden />
                  ) : (
                    ch.order
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{ch.title}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    <span>{formatVideoTime(ch.durationSec)}</span>
                    <span>·</span>
                    <span>
                      {locked
                        ? "เรียนบทก่อนหน้าเพื่อปลดล็อก"
                        : originallyLocked && previewMode
                          ? "ล็อกสำหรับผู้เรียน (ครูข้ามมาตรวจได้)"
                          : `ดูแล้ว ${ch.watchedPercent}%`}
                    </span>
                  </span>
                </span>
                {isCurrent && (
                  <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    {previewMode ? "กำลังตรวจ" : "กำลังเรียน"}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
