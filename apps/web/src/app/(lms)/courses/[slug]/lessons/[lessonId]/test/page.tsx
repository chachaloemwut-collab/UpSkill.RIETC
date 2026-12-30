import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Alert, buttonClass } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { InstructorQuizPreview } from "@/components/course/InstructorQuizPreview";
import { QuizRunner } from "@/components/course/QuizRunner";
import { AcademicIntegrityBanner } from "@/components/study";
import { academicIntegrityMetadata } from "@/lib/academic-integrity";
import { ctx } from "@/server/context";
import { getCurrentUser } from "@/server/auth/session";
import { getCourseForViewer } from "@/server/courses/courses.service";

export const metadata = academicIntegrityMetadata("แบบทดสอบท้ายคลิป");

export default async function LessonTestPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const data = await getCourseForViewer(slug, user);
  if (!data) notFound();

  const isPreview = !data.enrollment && data.manager;
  if (!data.enrollment && !isPreview) redirect(`/courses/${slug}`);

  const lesson = data.lessons.find((item) => item.id === lessonId);
  if (!lesson || !lesson.lessonTestRequired) notFound();
  const averageRule = data.completionRule === "lesson_tests_average";
  const idx = data.lessons.indexOf(lesson);
  const next = data.lessons.slice(idx + 1).find((l) => !l.broken);
  const continueHref = next ? `/courses/${slug}/lessons/${next.id}` : `/courses/${slug}`;

  if (isPreview) {
    const rows = await ctx()
      .db.selectFrom("quiz_questions")
      .select(["id", "question_text", "options", "correct_option_id"])
      .where("course_id", "=", data.course.id)
      .where("lesson_id", "=", lesson.id)
      .where("assessment_type", "=", "lesson")
      .where("is_active", "=", true)
      .orderBy("created_at")
      .execute();

    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          eyebrow={<span className="flex items-center gap-1.5"><Link href={`/courses/${slug}`}>{data.course.title}</Link><ChevronRight className="h-3.5 w-3.5" /> คลิปที่ {lesson.order}</span>}
          title={`ทดลองทำแบบทดสอบท้ายคลิป: ${lesson.title}`}
          description="โหมดพรีวิวผู้สอน — ตรวจสอบคำถามและเฉลยได้อิสระโดยไม่บันทึกผลสอบ"
        />
        <InstructorQuizPreview
          slug={slug}
          courseId={data.course.id}
          passingScore={data.course.passing_quiz_score}
          assessmentLabel={`แบบทดสอบท้ายคลิปที่ ${lesson.order}`}
          questions={rows.map((r) => ({
            id: r.id,
            questionText: r.question_text,
            options: r.options as Array<{ id: string; text: string }>,
            correctOptionId: r.correct_option_id,
          }))}
        />
      </div>
    );
  }

  // average rule: a lesson already answered may be retaken to raise its best score, unless it is already 100%
  const canRetake = averageRule && data.enrollment!.status !== "completed" && !lesson.lessonTestPassed;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow={<span className="flex items-center gap-1.5"><Link href={`/courses/${slug}`}>{data.course.title}</Link><ChevronRight className="h-3.5 w-3.5" /> คลิปที่ {lesson.order}</span>}
        title={`แบบทดสอบท้ายคลิป: ${lesson.title}`}
        description={averageRule ? `คะแนนของทุกคลิปรวมกันต้องได้อย่างน้อย ${data.course.passing_quiz_score}% จึงผ่านหลักสูตร` : "ผ่านแบบทดสอบท้ายคลิปเพื่อไปขั้นถัดไป"}
      />
      <AcademicIntegrityBanner mode="exam" className="mb-4" />
      {!lesson.completed ? (
        <div className="grid gap-4"><Alert variant="warning" title="ยังทำแบบทดสอบไม่ได้">กรุณาดูวิดีโอคลิปนี้ให้ครบก่อน</Alert><Link href={`/courses/${slug}/lessons/${lesson.id}`} className={buttonClass("outline", "lg", "justify-self-start")}>กลับไปดูคลิปนี้</Link></div>
      ) : lesson.lessonTestDone && !canRetake ? (
        <div className="grid gap-4"><Alert variant="success" title={lesson.lessonTestBestScore !== null ? `ทำแบบทดสอบคลิปนี้แล้ว · คะแนน ${Math.round(lesson.lessonTestBestScore)}%` : "ผ่านแบบทดสอบท้ายคลิปแล้ว"} /><Link href={continueHref} className={buttonClass("default", "lg", "justify-self-start")}>เรียนต่อ</Link></div>
      ) : (
        <div className="grid gap-4">
          {lesson.lessonTestDone && lesson.lessonTestBestScore !== null && (
            <Alert variant="default" title={`คะแนนที่ดีที่สุดของคลิปนี้ ${Math.round(lesson.lessonTestBestScore)}%`}>ทำใหม่ได้เพื่อเพิ่มคะแนนรวม ระบบใช้คะแนนครั้งที่ดีที่สุด</Alert>
          )}
          <QuizRunner courseId={data.course.id} slug={slug} passingScore={data.course.passing_quiz_score} timeLimitMin={Math.round(data.course.quiz_time_limit_sec / 60)} assessmentKind="lesson" lessonId={lesson.id} averageRule={averageRule} continueHref={continueHref} />
        </div>
      )}
    </div>
  );
}
