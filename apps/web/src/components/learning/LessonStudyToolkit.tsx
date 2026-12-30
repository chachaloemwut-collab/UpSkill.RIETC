"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AuthorPreviewBanner, LessonMobileDock, StudyNotePad, type StudyNote } from "@/components/study";

interface Props {
  lessonId: string;
  courseSlug: string;
  lessonOrder: number;
  totalLessons: number;
  prevHref?: string | null;
  nextHref?: string | null;
  nextLabel?: string;
  checkpointAtSec?: number | null;
  previewMode?: boolean;
}

const storageKey = (lessonId: string) => `upskill_lesson_notes_v1:${lessonId}`;

/**
 * Real-page learner & instructor study toolkit:
 * - Instructor preview banner with 1-click jump to in-video checkpoint
 * - Timestamped StudyNotePad persisted locally per lesson and synced with YouTube player time/seek
 * - Thumb-friendly LessonMobileDock for phone navigation
 */
export function LessonStudyToolkit({
  lessonId,
  lessonOrder,
  totalLessons,
  prevHref,
  nextHref,
  nextLabel = "คลิปถัดไป",
  checkpointAtSec,
  previewMode = false,
}: Props) {
  const router = useRouter();
  const [currentSec, setCurrentSec] = React.useState(0);
  const [notes, setNotes] = React.useState<StudyNote[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(storageKey(lessonId));
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Reset loaded notes cleanly when switching lessons
  const [prevLessonId, setPrevLessonId] = React.useState(lessonId);
  if (prevLessonId !== lessonId) {
    setPrevLessonId(lessonId);
    setCurrentSec(0);
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(storageKey(lessonId));
        const parsed = raw ? JSON.parse(raw) : [];
        setNotes(Array.isArray(parsed) ? parsed : []);
      } catch {
        setNotes([]);
      }
    }
  }

  React.useEffect(() => {
    const onTime = (ev: Event) => {
      const detail = (ev as CustomEvent<{ lessonId: string; sec: number }>).detail;
      if (detail?.lessonId === lessonId && typeof detail.sec === "number") {
        setCurrentSec(detail.sec);
      }
    };
    window.addEventListener("upskill:lesson-time", onTime);
    return () => window.removeEventListener("upskill:lesson-time", onTime);
  }, [lessonId]);

  const persist = (next: StudyNote[]) => {
    setNotes(next);
    try {
      window.localStorage.setItem(storageKey(lessonId), JSON.stringify(next));
    } catch {
      /* ignore quota errors */
    }
  };

  const jumpTo = (sec: number) => {
    window.dispatchEvent(new CustomEvent("upskill:lesson-seek", { detail: { lessonId, sec, play: true } }));
  };

  return (
    <div className="grid gap-4">
      {previewMode && (
        <AuthorPreviewBanner
          checkpointSec={checkpointAtSec ?? undefined}
          onJumpCheckpoint={checkpointAtSec != null ? () => jumpTo(Math.max(0, checkpointAtSec - 2)) : undefined}
          onResetPreview={() => jumpTo(0)}
        />
      )}

      <StudyNotePad
        currentSec={currentSec}
        notes={notes}
        onAdd={(n) => persist([...notes, { ...n, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }])}
        onRemove={(id) => persist(notes.filter((x) => x.id !== id))}
        onJump={jumpTo}
      />

      <div className="lg:hidden">
        <LessonMobileDock
          prevLabel="ก่อนหน้า"
          nextLabel={nextLabel}
          centerLabel={`คลิปที่ ${lessonOrder}/${totalLessons}`}
          canPrev={Boolean(prevHref)}
          canNext={Boolean(nextHref)}
          onPrev={prevHref ? () => router.push(prevHref) : undefined}
          onNext={nextHref ? () => router.push(nextHref) : undefined}
          onOpenOutline={() => document.getElementById("lesson-outline-aside")?.scrollIntoView({ behavior: "smooth" })}
        />
      </div>
    </div>
  );
}
