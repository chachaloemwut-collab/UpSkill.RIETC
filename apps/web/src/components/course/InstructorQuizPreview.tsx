"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { AuthorPreviewBanner, QuickCheckCard } from "@/components/study";
import { Alert, Badge, Button, Card, buttonClass } from "@/components/ui";

export interface PreviewQuestionItem {
  id: string;
  questionText: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
}

/**
 * Interactive instructor/admin quiz preview runner:
 * Allows course authors to test answering every question, inspect the answer key,
 * check simulated pass/fail percentage, and reset freely — ZERO quiz attempts written
 * and ZERO certificates issued.
 */
export function InstructorQuizPreview({
  slug,
  courseId,
  passingScore,
  questions,
  assessmentLabel,
}: {
  slug: string;
  courseId: string;
  passingScore: number;
  questions: PreviewQuestionItem[];
  assessmentLabel: string;
}) {
  const [results, setResults] = React.useState<Record<string, boolean>>({});
  const [resetKey, setResetKey] = React.useState(0);

  const answeredCount = Object.keys(results).length;
  const correctCount = Object.values(results).filter(Boolean).length;
  const scorePct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const resetAll = () => {
    setResults({});
    setResetKey((k) => k + 1);
  };

  return (
    <div className="grid gap-4">
      <AuthorPreviewBanner onResetPreview={resetAll} />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">ทดลองทำ {assessmentLabel}</span>
          <Badge variant="outline">ตอบแล้ว {answeredCount}/{questions.length} ข้อ</Badge>
          {answeredCount > 0 && (
            <Badge variant={scorePct >= passingScore ? "success" : "warning"}>
              คะแนนจำลอง {scorePct}% (เกณฑ์ผ่าน {passingScore}%)
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {answeredCount > 0 && (
            <Button size="sm" variant="outline" onClick={resetAll}>
              <RotateCcw className="h-3.5 w-3.5" /> ล้างคำตอบทั้งหมด
            </Button>
          )}
          <Link href={`/instructor/courses/${courseId}`} className={buttonClass("outline", "sm")}>
            กลับหน้าแก้ไขหลักสูตร
          </Link>
          <Link href={`/courses/${slug}`} className={buttonClass("ghost", "sm")}>
            หน้าหลักสูตร
          </Link>
        </div>
      </Card>

      {questions.length === 0 ? (
        <Alert variant="warning" title="ยังไม่มีข้อสอบในชุดนี้">
          เพิ่มคำถามในหน้าแก้ไขหลักสูตรก่อน จึงจะทดลองทำแบบทดสอบได้
        </Alert>
      ) : (
        <div key={resetKey} className="grid gap-4">
          {questions.map((q, idx) => (
            <QuickCheckCard
              key={q.id}
              question={`ข้อที่ ${idx + 1}. ${q.questionText}`}
              choices={q.options.map((o) => ({ id: o.id, label: o.text }))}
              correctId={q.correctOptionId}
              explanation={`ข้อที่ถูกต้องคือ: ${q.options.find((o) => o.id === q.correctOptionId)?.text ?? "-"} (โหมดทดลองสำหรับผู้สอน — ไม่บันทึกผลสอบ)`}
              previewMode
              onResult={(passed) => setResults((prev) => ({ ...prev, [q.id]: passed }))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
