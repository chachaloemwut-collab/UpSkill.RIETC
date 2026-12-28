"use client";
import { GoalRing, JourneyArc, StatPill, WidgetGrid, WidgetTile } from "@/components/widgets";

export interface LearningSummaryProps {
  /** Lessons finished and total, across the courses still in progress. */
  lessonsDone: number;
  lessonsTotal: number;
  studySec: number;
  completedCourses: number;
  certificates: number;
  /** The in-progress course to show on the journey line (the first in the list). */
  current?: { title: string; done: number; total: number } | null;
}

/** The moving summary at the top of คอร์สของฉัน: lessons ring, the current course's journey, and totals. */
export function LearningSummary({ lessonsDone, lessonsTotal, studySec, completedCourses, certificates, current }: LearningSummaryProps) {
  const hours = Math.round((studySec / 3600) * 10) / 10;
  return (
    <WidgetGrid className="mb-6">
      {lessonsTotal > 0 && (
        <WidgetTile title="บทเรียนที่เรียนจบ (คอร์สที่กำลังเรียน)" rows={2}>
          <GoalRing value={lessonsDone} goal={lessonsTotal} label="บท" />
        </WidgetTile>
      )}
      {current && current.total > 0 && (
        <WidgetTile title={current.title} cols={2}>
          <JourneyArc done={current.done} total={current.total} />
        </WidgetTile>
      )}
      <WidgetTile title="สรุป">
        <div className="grid gap-2">
          <StatPill label="ชั่วโมงเรียน" value={hours} format={(n) => n.toLocaleString("th-TH", { maximumFractionDigits: 1 })} />
          <StatPill label="เรียนจบแล้ว" value={completedCourses} />
          <StatPill label="วุฒิบัตร" value={certificates} />
        </div>
      </WidgetTile>
    </WidgetGrid>
  );
}
