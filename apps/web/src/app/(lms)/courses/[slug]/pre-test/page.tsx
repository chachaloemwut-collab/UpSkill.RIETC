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

export const metadata = academicIntegrityMetadata("Pre-test");

export default async function PreTestPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const data = await getCourseForViewer(slug, user);
  if (!data) notFound();

  const isPreview = !data.enrollment && data.manager;
  if (!data.enrollment && !isPreview) redirect(`/courses/${slug}`);
  if (!data.preTest.required) redirect(`/courses/${slug}`);

  if (isPreview) {
    const rows = await ctx()
      .db.selectFrom("quiz_questions")
      .select(["id", "question_text", "options", "correct_option_id"])
      .where("course_id", "=", data.course.id)
      .where("assessment_type", "=", "pre")
      .where("is_active", "=", true)
      .orderBy("created_at")
      .execute();

    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          eyebrow={<span className="flex items-center gap-1.5"><Link href={`/courses/${slug}`} className="truncate transition-colors hover:text-foreground">{data.course.title}</Link><ChevronRight className="h-3.5 w-3.5" /> ทดลองทำ Pre-test</span>}
          title="ทดลองทำแบบประเมินก่อนเรียน (โหมดผู้สอน)"
          description="ตรวจสอบคำถามและเฉลย Pre-test ได้อิสระโดยไม่บันทึกผลสอบ"
        />
        <InstructorQuizPreview
          slug={slug}
          courseId={data.course.id}
          passingScore={0}
          assessmentLabel="แบบประเมินก่อนเรียน (Pre-test)"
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
            <ChevronRight className="h-3.5 w-3.5" /> Pre-test
          </span>
        }
        title="แบบประเมินก่อนเรียน"
        description="ใช้สำรวจความรู้พื้นฐานก่อนเริ่มอบรม ผลคะแนนไม่ใช้ตัดสิทธิ์การเรียน"
      />
      <AcademicIntegrityBanner mode="pre_test" className="mb-4" />
      {data.preTest.completed ? (
        <div className="grid gap-4">
          <Alert variant="success" title="ทำ Pre-test เรียบร้อยแล้ว" />
          <Link href={`/courses/${slug}`} className={buttonClass("default", "lg", "justify-self-start")}>เริ่มเรียน</Link>
        </div>
      ) : (
        <QuizRunner courseId={data.course.id} slug={slug} passingScore={data.course.passing_quiz_score} timeLimitMin={Math.round(data.course.quiz_time_limit_sec / 60)} assessmentKind="pre" />
      )}
    </div>
  );
}
