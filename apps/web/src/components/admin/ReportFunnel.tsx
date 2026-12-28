"use client";
import { GoalRing, StatPill, WidgetGrid, WidgetTile } from "@/components/widgets";

export interface ReportFunnelProps {
  enrolled: number;
  inProgress: number;
  completed: number;
  certified: number;
}

/**
 * The moving summary at the top of รายงานผู้อบรม: how many of the enrolments matching the filter finished, and how
 * many hold a certificate, each as a ring against the enrolments. The two rings are separate shares of the same
 * enrolments (one person can be in both), so they are never added together.
 */
export function ReportFunnel({ enrolled, inProgress, completed, certified }: ReportFunnelProps) {
  if (enrolled === 0) return null;
  return (
    <WidgetGrid className="no-print mb-6">
      <WidgetTile title="เรียนจบจากที่ลงทะเบียน" rows={2}>
        <GoalRing value={completed} goal={enrolled} label="คน" />
      </WidgetTile>
      <WidgetTile title="ได้รับวุฒิบัตรจากที่ลงทะเบียน" rows={2}>
        <GoalRing value={certified} goal={enrolled} label="คน" />
      </WidgetTile>
      <WidgetTile title="ตามตัวกรองนี้">
        <div className="grid gap-2">
          <StatPill label="ลงทะเบียน" value={enrolled} />
          <StatPill label="กำลังเรียน" value={inProgress} />
        </div>
      </WidgetTile>
    </WidgetGrid>
  );
}
