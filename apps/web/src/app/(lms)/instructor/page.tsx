import { formatStudyDurationTh } from "@upskill/core/study-hours";
import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, BookOpen, CheckCircle2, Presentation, TriangleAlert, Users } from "lucide-react";
import { Badge, Card, EmptyState, Table } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { CreateCourseDialog } from "@/components/instructor/CreateCourseForm";
import { VISIBILITY, formatDateTh, youtubeThumb } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";
import { listInstructors, listMyCourses } from "@/server/courses/instructor.service";
import { AdminCreateCourseDialog } from "@/components/admin/CourseOwnerActions";

export const metadata: Metadata = { title: "จัดการหลักสูตร" };

export default async function InstructorPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "instructor" && user.role !== "admin") redirect("/");
  return <Suspense fallback={<LoadingSkeleton label="กำลังโหลดหลักสูตรที่ดูแล" />}><InstructorOverview user={user} /></Suspense>;
}

async function InstructorOverview({ user }: { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }) {
  const isAdmin = user.role === "admin";
  const canCreate = isAdmin || user.canCreateCourses;
  const [courses, instructors] = await Promise.all([listMyCourses(user), isAdmin ? listInstructors() : Promise.resolve([])]);
  const learners = courses.reduce((n, c) => n + c.enrollment_count, 0);
  const graduates = courses.reduce((n, c) => n + c.completed_count, 0);
  const broken = courses.reduce((n, c) => n + c.broken_count, 0);

  return (
    <>
      <PageHeader
        title="จัดการหลักสูตร"
        description={
          isAdmin
            ? "ผู้ดูแลระบบเห็นและแก้ไขได้ทุกรายวิชา สร้างรายวิชาแทนผู้สอน และนำไปจัดเป็นหลักสูตรอบรม"
            : canCreate
              ? "สร้างและดูแลหลักสูตรของคุณ ติดตามจำนวนผู้เรียน"
              : "ดูแลและแก้ไขหลักสูตรที่ผู้ดูแลระบบมอบหมายให้คุณ ติดตามจำนวนผู้เรียน"
        }
      >
        {isAdmin ? (
          <AdminCreateCourseDialog instructors={instructors} selfId={user.id} />
        ) : canCreate ? (
          <CreateCourseDialog />
        ) : (
          <Badge variant="outline">สร้างหลักสูตรใหม่ได้เฉพาะผู้สอนที่ผู้ดูแลระบบกำหนด</Badge>
        )}
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard index={0} label="หลักสูตรทั้งหมด" value={courses.length} unit="หลักสูตร" hint={`เผยแพร่ ${courses.filter((c) => c.visibility === "published").length} หลักสูตร`} icon={<Presentation />} />
        <StatCard index={1} label="ผู้เรียนทั้งหมด" value={learners} unit="คน" icon={<Users />} />
        <StatCard index={2} label="เรียนจบแล้ว" value={graduates} unit="คน" hint={learners ? `${Math.round((graduates / learners) * 100)}% ของผู้เรียน` : undefined} icon={<CheckCircle2 />} />
        <StatCard index={3} label="วิดีโอที่ต้องแก้ไข" value={broken} unit="บท" hint={broken ? "ผู้เรียนเข้าบทเหล่านี้ไม่ได้" : "ทุกวิดีโอใช้งานได้"} icon={<TriangleAlert />} />
      </div>

      <Card className="mt-6">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="font-semibold">{isAdmin ? "ทุกหลักสูตรในระบบ" : "หลักสูตรของฉัน"}</h2>
          <span className="text-sm text-muted-foreground">{courses.length} หลักสูตร</span>
        </div>
        {courses.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="ยังไม่มีหลักสูตร"
              description={
                canCreate
                  ? "กด “สร้างหลักสูตร” เพื่อเริ่มต้น เพิ่มบทเรียนจากลิงก์ YouTube ได้ทันที"
                  : "รอผู้ดูแลระบบมอบหมายรายวิชาให้คุณ หรือเปิดสิทธิ์สร้างหลักสูตรใหม่ในหน้าจัดการสมาชิก"
              }
            />
          </div>
        ) : (
          <div className="p-3">
            <Table className="mobile-records [&_td]:py-2.5">
              <thead>
                <tr>
                  <th>หลักสูตร</th>
                  {isAdmin && <th>ผู้สอน</th>}
                  <th>สถานะ</th>
                  <th className="text-right">บทเรียน</th>
                  <th className="text-right">ผู้เรียน</th>
                  <th className="text-right">จบแล้ว</th>
                  <th>แก้ไขล่าสุด</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => {
                  const vis = VISIBILITY[c.visibility];
                  const thumb = youtubeThumb(c.cover_video_id);
                  return (
                    <tr key={c.id}>
                      <td data-label="หลักสูตร">
                        <Link href={`/instructor/courses/${c.id}`} className="group flex items-center gap-3">
                          <span className="relative block h-10 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                            {thumb ? <Image src={thumb} alt="" fill sizes="64px" className="object-cover" /> : <BookOpen className="m-auto mt-3 h-4 w-4 text-muted-foreground" />}
                          </span>
                          <span className="max-w-xs truncate font-medium group-hover:underline">{c.title}</span>
                          {c.is_verified_course && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-success" aria-label="Verified" />}
                        </Link>
                      </td>
                      {isAdmin && <td data-label="ผู้สอน" className="text-muted-foreground">{c.instructor_id === user.id ? "คุณ" : c.instructor_name}</td>}
                      <td data-label="สถานะ">
                        <div className="flex gap-1.5">
                          <Badge variant={vis?.variant ?? "secondary"}>{vis?.label ?? c.visibility}</Badge>
                          {c.broken_count > 0 && <Badge variant="destructive">วิดีโอเสีย {c.broken_count}</Badge>}
                          {c.program_count > 0 && <Badge variant="outline">ในหลักสูตรอบรม</Badge>}
                        </div>
                      </td>
                      <td data-label="บทเรียน" className="text-right tabular-nums">
                        {c.lesson_count} <span className="text-xs text-muted-foreground">({formatStudyDurationTh(c.total_duration_sec)})</span>
                      </td>
                      <td data-label="ผู้เรียน" className="text-right tabular-nums">{c.enrollment_count.toLocaleString("th-TH")}</td>
                      <td data-label="จบแล้ว" className="text-right tabular-nums">{c.completed_count.toLocaleString("th-TH")}</td>
                      <td data-label="แก้ไขล่าสุด" className="text-muted-foreground">{formatDateTh(c.updated_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
      </Card>
    </>
  );
}
