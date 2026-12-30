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

export const metadata = academicIntegrityMetadata("แบบทดสอบ");

export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const data = await getCourseForViewer(slug, user);
  if (!data) notFound();

  const isPreview = !data.enrollment && data.manager;
  if (!data.enrollment && !isPreview) redirect(`/courses/${slug}`);

  if (isPreview) {
    const rows = await ctx()
      .db.selectFrom("quiz_questions")
      .select(["id", "question_text", "options", "correct_option_id"])
      .where("course_id", "=", data.course.id)
      .where("assessment_type", "=", "post")
      .where("is_active", "=", true)
      .orderBy("created_at")
      .execute();

    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          eyebrow={
            <span className="flex items-center gap-1.5">
              <Link href={`/courses/${slug}`} className="truncate transition-colors hover:text-foreground">
                {data.course.title}
              </Link>
              <ChevronRight className="h-3.5 w-3.5" /> ทดลองทำ Post-test
            </span>
          }
          title="ทดลองทำแบบทดสอบท้ายหลักสูตร (โหมดผู้สอน)"
          description="ตรวจสอบคำถาม ตัวเลือก และเฉลยได้อิสระโดยไม่บันทึกผลสอบและไม่ออกวุฒิบัตร"
        />
        <InstructorQuizPreview
          slug={slug}
          courseId={data.course.id}
          passingScore={data.course.passing_quiz_score}
          assessmentLabel="แบบทดสอบท้ายหลักสูตร (Post-test)"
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

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-1.5">
            <Link href={`/courses/${slug}`} className="truncate transition-colors hover:text-foreground">
              {data.course.title}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" /> แบบทดสอบ
          </span>
        }
        title="แบบทดสอบท้ายหลักสูตร"
        description="ตอบคำถามให้ได้คะแนนตามเกณฑ์เพื่อรับวุฒิบัตร"
      />
      <AcademicIntegrityBanner mode="exam" className="mb-4" />
      {data.enrollment!.status === "completed" ? (
        <div className="grid gap-4">
          <Alert variant="success" title="คุณสอบผ่านหลักสูตรนี้แล้ว" />
          <Link href={`/courses/${slug}/certificate`} className={buttonClass("default", "lg", "justify-self-start")}>
            ไปหน้าวุฒิบัตร
          </Link>
        </div>
      ) : data.completionRule === "lesson_tests_average" ? (
        <div className="grid gap-4">
          <Alert variant="default" title="หลักสูตรนี้ไม่มีแบบทดสอบท้ายหลักสูตร">ผลการเรียนคิดจากคะแนนแบบทดสอบท้ายคลิปรวมกัน</Alert>
          <Link href={`/courses/${slug}`} className={buttonClass("outline", "md", "justify-self-start")}>กลับไปหน้าหลักสูตร</Link>
        </div>
      ) : !data.postTest.configured ? (
        <div className="grid gap-4">
          <Alert variant="warning" title="ยังไม่ได้ตั้งค่า Post-test">กรุณาติดต่อผู้สอน</Alert>
          <Link href={`/courses/${slug}`} className={buttonClass("outline", "md", "justify-self-start")}>กลับไปหน้าหลักสูตร</Link>
        </div>
      ) : !data.readyForPostTest ? (
        <div className="grid gap-4">
          <Alert variant="warning" title="ยังทำ Post-test ไม่ได้">กรุณาเรียนและผ่านแบบทดสอบท้ายคลิปให้ครบก่อน</Alert>
          <Link href={`/courses/${slug}`} className={buttonClass("outline", "md", "justify-self-start")}>
            กลับไปหน้าหลักสูตร
          </Link>
        </div>
      ) : (
        <QuizRunner
          courseId={data.course.id}
          slug={slug}
          passingScore={data.course.passing_quiz_score}
          timeLimitMin={Math.round(data.course.quiz_time_limit_sec / 60)}
        />
      )}
    </div>
  );
}
