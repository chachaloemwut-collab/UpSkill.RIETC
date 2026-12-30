/**
 * Instructor course management (spec 5.3). Every function starts with loadOwnedCourse():
 * IDOR check `course.instructor_id === current_user.id` (admins may manage any course).
 */
import "server-only";
import { COURSE_TYPE_INFO, extractYouTubeVideoId, gradeWithKeyOverride, parseApplicationSettings, type AttemptSnapshotItem, type VideoValidation } from "@upskill/core";
import { parseCourseSigners } from "@upskill/core/certificate-patterns";
import { sql, type Tx } from "@upskill/db";
import { fetchVideos } from "@upskill/infra/youtube-client";
import { ctx } from "../context";
import { addEmailToOutbox } from "../email/outbox.service";
import { HttpError } from "../http";
import { audit } from "../audit";
import { slugify } from "../slug";
import { getCourseDefaults } from "../system-settings.service";
import type { CurrentUser } from "../auth/session";

export const PUBLISH_RULES = { minTotalDurationSec: 600, minQuestions: 3 } as const;

const YT_ERRORS: Record<Exclude<VideoValidation, { ok: true }>["reason"], string> = {
  NOT_FOUND: "ไม่พบวิดีโอนี้บน YouTube",
  NOT_EMBEDDABLE: "เจ้าของคลิปปิดการฝังวิดีโอ (embed) ไว้",
  NOT_PUBLIC: "วิดีโอต้องเป็น Public หรือ Unlisted เท่านั้น",
  LIVE_OR_UPCOMING: "ไม่รองรับไลฟ์สด",
  AGE_RESTRICTED: "วิดีโอจำกัดอายุไม่สามารถฝังได้",
  NOT_PROCESSED: "วิดีโอยังประมวลผลไม่เสร็จ",
  BAD_DURATION: "อ่านความยาววิดีโอไม่ได้",
};

export async function loadOwnedCourse(user: CurrentUser, courseId: string) {
  const c = await ctx()
    .db.selectFrom("courses")
    .select(["id", "instructor_id", "visibility", "title"])
    .where("id", "=", courseId)
    .executeTakeFirst();
  // 404 (not 403) so non-owners can't probe which course ids exist
  if (!c || (c.instructor_id !== user.id && user.role !== "admin")) throw new HttpError(404, "NOT_FOUND");
  return c;
}

/** Instructors see their own courses; admins see every course (with its instructor) so they can manage all of them */
export async function getCertPresets(user: CurrentUser, excludeCourseId?: string) {
  return ctx()
    .db.selectFrom("courses")
    .select([
      "id", "title",
      "credential_enabled", "credential_type", "credential_name_th", "credential_name_en",
      "credential_template_key", "credential_text_align", "credential_validity_days",
      "credential_signer_name", "credential_signer_title",
      "credential_achievement_th", "credential_achievement_en",
      "credential_background_url",
    ])
    .$if(user.role !== "admin", (q) => q.where("instructor_id", "=", user.id))
    .$if(!!excludeCourseId, (q) => q.where("id", "!=", excludeCourseId!))
    .orderBy("title")
    .execute();
}

export async function listMyCourses(user: CurrentUser) {
  return ctx()
    .db.selectFrom("courses as c")
    .innerJoin("users as u", "u.id", "c.instructor_id")
    .select([
      "c.id", "c.slug", "c.title", "c.visibility", "c.total_duration_sec", "c.is_verified_course", "c.updated_at", "c.instructor_id",
      sql<string>`coalesce(u.legal_full_name_th, u.legal_full_name_en, split_part(u.email, '@', 1))`.as("instructor_name"),
      sql<number>`(select count(*)::int from lessons l where l.course_id = c.id)`.as("lesson_count"),
      sql<number>`(select count(*)::int from enrollments e where e.course_id = c.id)`.as("enrollment_count"),
      sql<number>`(select count(*)::int from lessons l where l.course_id = c.id and l.video_status <> 'active')`.as("broken_count"),
      sql<number>`(select count(*)::int from enrollments e where e.course_id = c.id and e.status = 'completed')`.as("completed_count"),
      sql<string | null>`(select l.youtube_video_id from lessons l where l.course_id = c.id order by l.sequence_order limit 1)`.as("cover_video_id"),
      sql<number>`(select count(*)::int from program_courses pc where pc.course_id = c.id)`.as("program_count"),
    ])
    .$if(user.role !== "admin", (q) => q.where("c.instructor_id", "=", user.id))
    .orderBy("c.updated_at", "desc")
    .execute();
}

/** Users who may own a course (active instructors and admins), for the admin's instructor picker */
export async function listInstructors() {
  return ctx()
    .db.selectFrom("users")
    .select(["id", "email", sql<string>`coalesce(legal_full_name_th, legal_full_name_en, split_part(email, '@', 1))`.as("name"), "role"])
    .where("role", "in", ["instructor", "admin"])
    .where("status", "=", "active")
    .where("is_system_owner", "=", false)
    .orderBy("email")
    .limit(500)
    .execute();
}

async function assertCourseOwnerCandidate(instructorId: string) {
  const owner = await ctx()
    .db.selectFrom("users")
    .select(["id", "role", "status"])
    .where("id", "=", instructorId)
    .executeTakeFirst();
  if (!owner || owner.status !== "active" || (owner.role !== "instructor" && owner.role !== "admin")) {
    throw new HttpError(422, "INSTRUCTOR_INVALID", "ผู้สอนต้องเป็นบัญชีผู้สอนหรือผู้ดูแลที่ใช้งานอยู่");
  }
}

/** Admin moves a course to another instructor. Audited: it changes who signs certificates and who may not enroll. */
export async function reassignInstructor(admin: CurrentUser, courseId: string, instructorId: string, meta: { ip: string }) {
  if (admin.role !== "admin") throw new HttpError(403, "FORBIDDEN");
  const { db } = ctx();
  const course = await db.selectFrom("courses").select(["id", "instructor_id"]).where("id", "=", courseId).executeTakeFirst();
  if (!course) throw new HttpError(404, "NOT_FOUND");
  if (course.instructor_id === instructorId) return;
  await assertCourseOwnerCandidate(instructorId);
  // Anti-farming: the new instructor must not be a learner of this course
  const enrolled = await db.selectFrom("enrollments").select("id").where("course_id", "=", courseId).where("user_id", "=", instructorId).executeTakeFirst();
  if (enrolled) throw new HttpError(409, "INSTRUCTOR_ENROLLED", "ผู้สอนคนนี้ลงทะเบียนเรียนรายวิชานี้อยู่ จึงเป็นผู้สอนไม่ได้");
  await db.updateTable("courses").set({ instructor_id: instructorId }).where("id", "=", courseId).execute();
  await audit(db, { action: "course.instructor_changed", userId: admin.id, entityType: "course", entityId: courseId, ip: meta.ip, details: { from: course.instructor_id, to: instructorId } });
}

export async function getCourseForEditing(user: CurrentUser, courseId: string) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  const course = await db.selectFrom("courses").selectAll().where("id", "=", courseId).executeTakeFirstOrThrow();
  const lessons = await db
    .selectFrom("lessons")
    .select(["id", "sequence_order", "title", "youtube_video_id", "duration_sec", "video_status", "is_public", "checkpoint_question", "checkpoint_options", "checkpoint_correct_index", "checkpoint_at_sec", "unit_id", "description", "learner_note"])
    .where("course_id", "=", courseId)
    .orderBy("sequence_order")
    .execute();
  // Includes the answer key: this view is for the course owner only
  const questions = await db
    .selectFrom("quiz_questions")
    .select(["id", "question_text", "options", "correct_option_id", "assessment_type", "lesson_id"])
    .where("course_id", "=", courseId)
    .where("is_active", "=", true)
    .orderBy("created_at")
    .execute();
  const units = await db.selectFrom("course_units").select(["id", "sequence_order", "title", "summary"]).where("course_id", "=", courseId).orderBy("sequence_order").execute();
  return { course, lessons, questions, units };
}

export async function createCourse(
  user: CurrentUser,
  input: { title: string; description?: string | undefined; instructorId?: string | undefined; courseType?: "certified_training" | "short_course" | undefined },
  meta?: { ip: string },
) {
  if (user.role !== "instructor" && user.role !== "admin") throw new HttpError(403, "FORBIDDEN");
  // Instructors may create new courses only when explicitly authorized by an administrator.
  if (user.role !== "admin") {
    const permission = await ctx()
      .db.selectFrom("users")
      .select("can_create_courses")
      .where("id", "=", user.id)
      .executeTakeFirst();
    if (!permission?.can_create_courses) throw new HttpError(403, "COURSE_CREATION_NOT_ALLOWED");
  }
  // Only admins may create a course on behalf of another instructor
  if (input.instructorId && input.instructorId !== user.id) {
    if (user.role !== "admin") throw new HttpError(403, "FORBIDDEN");
    await assertCourseOwnerCandidate(input.instructorId);
  }
  const instructorId = input.instructorId ?? user.id;
  const { db } = ctx();
  const defaults = await getCourseDefaults();
  const c = await db
    .insertInto("courses")
    .values({
      instructor_id: instructorId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      slug: slugify(input.title, "course"),
      course_type: input.courseType ?? "certified_training",
      // Both course types issue a วุฒิบัตร by default; the owner can still rename the document in settings
      credential_name_th: COURSE_TYPE_INFO[input.courseType ?? "certified_training"].defaultCredentialName,
      // Wording of an online-training วุฒิบัตร (the score is never printed, passing is what earns it)
      credential_achievement_th: "ได้ผ่านการอบรมออนไลน์",
      // Pre-fill from system defaults so new courses start with admin-configured criteria
      min_watch_percentage: defaults.min_watch_percentage,
      passing_quiz_score: defaults.passing_quiz_score,
      max_quiz_attempts_per_day: defaults.max_quiz_attempts_per_day,
      quiz_time_limit_sec: defaults.quiz_time_limit_min * 60,
      is_sequential_locked: defaults.is_sequential_locked,
      navigation_mode: defaults.navigation_mode as "free_complete" | "linear",
      completion_rule: defaults.completion_rule as "post_test" | "lesson_tests_average",
    })
    .returning(["id", "slug"])
    .executeTakeFirstOrThrow();
  if (instructorId !== user.id) {
    await audit(db, { action: "course.created_for_instructor", userId: user.id, entityType: "course", entityId: c.id, ip: meta?.ip, details: { instructorId } });
  }
  return c;
}

const COURSE_RESTORABLE_FIELDS = ["title", "description"] as const;
type CourseRestorableField = (typeof COURSE_RESTORABLE_FIELDS)[number];

export async function updateCourse(
  user: CurrentUser,
  courseId: string,
  patch: Partial<{
    title: string;
    description: string | null;
    min_watch_percentage: number;
    passing_quiz_score: number;
    is_sequential_locked: boolean;
    max_quiz_attempts_per_day: number;
    quiz_time_limit_sec: number;
    credential_enabled: boolean;
    credential_type: string;
    credential_name_th: string;
    credential_name_en: string | null;
    credential_template_key: string;
    credential_validity_days: number | null;
    credential_signer_name: string | null;
    credential_signer_title: string | null;
    credential_achievement_th: string;
    credential_achievement_en: string | null;
    credential_background_url: string | null;
    credential_text_align: string;
    navigation_mode: "linear" | "free_complete";
    completion_rule: "post_test" | "lesson_tests_average";
    course_type: "certified_training" | "short_course";
    application_settings: unknown;
  }>,
  ip?: string,
  expectedUpdatedAt?: string,
) {
  const { db } = ctx();
  await loadOwnedCourse(user, courseId);
  if (Object.keys(patch).length === 0) return;

  const changedRestorable = (Object.keys(patch) as string[]).filter((k) =>
    (COURSE_RESTORABLE_FIELDS as readonly string[]).includes(k),
  ) as CourseRestorableField[];

  let before: Partial<Record<CourseRestorableField, string | null>> = {};
  if (changedRestorable.length > 0) {
    const row = await db.selectFrom("courses").select(changedRestorable).where("id", "=", courseId).executeTakeFirst();
    if (row) before = row as typeof before;
  }

  const { application_settings, ...rest } = patch;
  let syncedSignersJson: string | undefined;
  if ("credential_signer_name" in rest || "credential_signer_title" in rest) {
    const existing = await db
      .selectFrom("courses")
      .select(["credential_signers", "credential_signer_name", "credential_signer_title", "credential_signature_key"])
      .where("id", "=", courseId)
      .executeTakeFirst();
    if (existing) {
      const signers = parseCourseSigners(existing.credential_signers, {
        name: existing.credential_signer_name,
        title: existing.credential_signer_title,
        signatureKey: existing.credential_signature_key,
      });
      const nextName = "credential_signer_name" in rest ? (rest.credential_signer_name?.trim() ?? "") : (signers[0]?.name ?? "");
      const nextTitle = "credential_signer_title" in rest ? (rest.credential_signer_title?.trim() || null) : (signers[0]?.title ?? null);
      if (signers.length > 0) {
        signers[0] = { ...signers[0]!, name: nextName, title: nextTitle };
      } else if (nextName || nextTitle) {
        signers.push({ id: "signer-1", name: nextName, title: nextTitle, signature_key: existing.credential_signature_key });
      }
      syncedSignersJson = JSON.stringify(signers);
    }
  }
  const result = await db
    .updateTable("courses")
    .set({
      ...rest,
      ...(syncedSignersJson !== undefined ? { credential_signers: syncedSignersJson } : {}),
      ...(application_settings !== undefined ? { application_settings: JSON.stringify(parseApplicationSettings(application_settings)) } : {}),
    })
    .where("id", "=", courseId)
    // Millisecond precision: the editor's copy came through a JS Date
    .$if(Boolean(expectedUpdatedAt), (q) => q.where(sql<boolean>`date_trunc('milliseconds', updated_at) = date_trunc('milliseconds', ${expectedUpdatedAt!}::timestamptz)`))
    .executeTakeFirst();
  if (expectedUpdatedAt && Number(result.numUpdatedRows) === 0) {
    throw new HttpError(409, "EDIT_CONFLICT", "หลักสูตรนี้ถูกแก้ไขโดยผู้อื่นหลังจากที่คุณเปิดหน้านี้ โหลดหน้าใหม่เพื่อดูข้อมูลล่าสุด แล้วแก้ไขอีกครั้ง");
  }

  if (ip && changedRestorable.length > 0) {
    const after: Partial<Record<CourseRestorableField, string | null>> = {};
    for (const f of changedRestorable) after[f] = (patch as Record<string, string | null>)[f] ?? null;
    await audit(db, { action: "course.updated", userId: user!.id, entityType: "course", entityId: courseId, ip, details: { before, after } });
  }
}

/** List recent audit history for a course (last 100 entries). */
export async function getCourseHistory(user: CurrentUser, courseId: string) {
  await loadOwnedCourse(user, courseId);
  return ctx()
    .db.selectFrom("audit_logs")
    .select(["id", "action", "user_id", "details", "created_at"])
    .where("entity_type", "=", "course")
    .where("entity_id", "=", courseId)
    .orderBy("created_at", "desc")
    .limit(100)
    .execute();
}

/**
 * Restore restorable fields (title, description) from a specific audit_log entry's before-state.
 * Creates a new audit entry with action "course.restored" and a reference to the source entry.
 * Does NOT restore: completion rules, quiz scores, enrollment settings, credential config.
 */
export async function restoreCourseDraft(
  user: CurrentUser,
  courseId: string,
  auditLogId: number | string,
  fields: CourseRestorableField[],
  ip: string,
) {
  const { db } = ctx();
  await loadOwnedCourse(user, courseId);

  const sanitized = fields.filter((f) => (COURSE_RESTORABLE_FIELDS as readonly string[]).includes(f));
  if (sanitized.length === 0) throw new HttpError(400, "NO_RESTORABLE_FIELDS");

  const entry = await db
    .selectFrom("audit_logs")
    .select(["id", "details"])
    .where("id", "=", String(auditLogId))
    .where("entity_type", "=", "course")
    .where("entity_id", "=", courseId)
    .executeTakeFirst();
  if (!entry) throw new HttpError(404, "HISTORY_ENTRY_NOT_FOUND");

  const details = entry.details as Record<string, unknown>;
  const before = (details.before ?? {}) as Record<string, string | null>;

  const patch: Record<string, string | null> = {};
  for (const f of sanitized) {
    if (!(f in before)) throw new HttpError(409, "FIELD_NOT_IN_SNAPSHOT", `ไม่มีค่าก่อนหน้าสำหรับ ${f} ในรายการประวัตินี้`);
    patch[f] = before[f] ?? null;
  }

  if (Object.keys(patch).length === 0) return { restored: [] };

  await db.updateTable("courses").set(patch).where("id", "=", courseId).execute();
  await audit(db, {
    action: "course.restored",
    userId: user!.id,
    entityType: "course",
    entityId: courseId,
    ip,
    details: { restoredFrom: String(auditLogId), fields: sanitized, restored: patch },
  });
  return { restored: sanitized };
}

async function lookupVideo(videoId: string, devDurationSec?: number): Promise<{ durationSec: number; title: string; isPublic: boolean }> {
  const { env } = ctx();
  if (!env.YOUTUBE_API_KEY) {
    // Development without a YouTube key: accept a manual duration. Never allowed in production (env requires the key).
    if (env.APP_ENV !== "production" && devDurationSec) return { durationSec: devDurationSec, title: "", isPublic: true };
    throw new HttpError(503, "YOUTUBE_NOT_CONFIGURED", "ยังไม่ได้ตั้งค่า YOUTUBE_API_KEY (dev: ระบุ dev_duration_sec)");
  }
  const result = (await fetchVideos(env.YOUTUBE_API_KEY, [videoId])).get(videoId);
  if (!result?.ok) throw new HttpError(422, result?.reason ?? "NOT_FOUND", YT_ERRORS[result?.reason ?? "NOT_FOUND"]);
  return { durationSec: result.durationSec, title: result.title, isPublic: result.isPublic };
}

async function recomputeDuration(trx: Tx, courseId: string) {
  await trx
    .updateTable("courses")
    .set({ total_duration_sec: sql<number>`(select coalesce(sum(duration_sec), 0)::int from lessons where course_id = ${courseId})` })
    .where("id", "=", courseId)
    .execute();
}

export async function addLesson(user: CurrentUser, courseId: string, input: { url: string; title?: string | undefined; devDurationSec?: number | undefined; isPublic?: boolean | undefined }) {
  await loadOwnedCourse(user, courseId);
  const videoId = extractYouTubeVideoId(input.url);
  if (!videoId) throw new HttpError(400, "INVALID_YOUTUBE_URL", "ลิงก์ YouTube ไม่ถูกต้อง");
  const video = await lookupVideo(videoId, input.devDurationSec);
  const title = (input.title?.trim() || video.title || "บทเรียน").slice(0, 255);
  const isPublic = input.isPublic !== undefined ? input.isPublic : (video.isPublic ?? true);

  return ctx()
    .db.transaction()
    .execute(async (trx) => {
      await trx.selectFrom("courses").select("id").where("id", "=", courseId).forUpdate().execute();
      const next = await trx
        .selectFrom("lessons")
        .select(sql<number>`coalesce(max(sequence_order), 0)::int + 1`.as("n"))
        .where("course_id", "=", courseId)
        .executeTakeFirstOrThrow();
      const lesson = await trx
        .insertInto("lessons")
        .values({ course_id: courseId, sequence_order: next.n, title, youtube_video_id: videoId, duration_sec: video.durationSec, is_public: isPublic })
        .returning(["id", "sequence_order", "duration_sec", "is_public"])
        .executeTakeFirstOrThrow();
      await recomputeDuration(trx, courseId);
      return lesson;
    });
}

/** Fix a broken lesson by pointing it at a new video (spec 3.2 #2) */
export async function replaceLessonVideo(user: CurrentUser, courseId: string, lessonId: string, input: { url: string; devDurationSec?: number | undefined; isPublic?: boolean | undefined }) {
  await loadOwnedCourse(user, courseId);
  const videoId = extractYouTubeVideoId(input.url);
  if (!videoId) throw new HttpError(400, "INVALID_YOUTUBE_URL", "ลิงก์ YouTube ไม่ถูกต้อง");
  const video = await lookupVideo(videoId, input.devDurationSec);
  const isPublic = input.isPublic !== undefined ? input.isPublic : (video.isPublic ?? true);

  await ctx()
    .db.transaction()
    .execute(async (trx) => {
      const res = await trx
        .updateTable("lessons")
        .set({ youtube_video_id: videoId, duration_sec: video.durationSec, is_public: isPublic, video_status: "active", video_checked_at: new Date() })
        .where("id", "=", lessonId)
        .where("course_id", "=", courseId)
        .executeTakeFirst();
      if (Number(res.numUpdatedRows) === 0) throw new HttpError(404, "NOT_FOUND");
      await trx
        .updateTable("lesson_progress")
        .set({ total_chunks_required: Math.ceil(video.durationSec / 10) })
        .where("lesson_id", "=", lessonId)
        .execute();
      await trx.updateTable("video_reports").set({ resolved_at: new Date() }).where("lesson_id", "=", lessonId).where("resolved_at", "is", null).execute();
      await recomputeDuration(trx, courseId);
    });
}

export async function updateLessonPrivacy(user: CurrentUser, courseId: string, lessonId: string, isPublic: boolean) {
  await loadOwnedCourse(user, courseId);
  await ctx().db.updateTable("lessons").set({ is_public: isPublic }).where("id", "=", lessonId).where("course_id", "=", courseId).execute();
}

export async function renameLesson(user: CurrentUser, courseId: string, lessonId: string, title: string) {
  await loadOwnedCourse(user, courseId);
  await ctx().db.updateTable("lessons").set({ title: title.trim() }).where("id", "=", lessonId).where("course_id", "=", courseId).execute();
}

export async function setLessonCheckpoint(
  user: CurrentUser,
  courseId: string,
  lessonId: string,
  input: { question: string; options: string[]; correctIndex: number; atSec: number } | null,
) {
  await loadOwnedCourse(user, courseId);
  await ctx()
    .db.updateTable("lessons")
    .set(
      input === null
        ? { checkpoint_question: null, checkpoint_options: null, checkpoint_correct_index: null, checkpoint_at_sec: null }
        : { checkpoint_question: input.question, checkpoint_options: JSON.stringify(input.options), checkpoint_correct_index: input.correctIndex, checkpoint_at_sec: input.atSec },
    )
    .where("id", "=", lessonId)
    .where("course_id", "=", courseId)
    .execute();
}

export async function deleteLesson(user: CurrentUser, courseId: string, lessonId: string) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  // A09: check regardless of visibility — course can be reverted to draft after learners enrolled
  const n = await db.selectFrom("enrollments").select(sql<number>`count(*)::int`.as("n")).where("course_id", "=", courseId).executeTakeFirstOrThrow();
  if (n.n > 0) throw new HttpError(409, "COURSE_HAS_LEARNERS", "หลักสูตรมีผู้เรียนแล้ว ไม่สามารถลบบทเรียนได้ (เปลี่ยนวิดีโอแทนได้)");
  await db.transaction().execute(async (trx) => {
    const del = await trx.deleteFrom("lessons").where("id", "=", lessonId).where("course_id", "=", courseId).returning("sequence_order").executeTakeFirst();
    if (!del) throw new HttpError(404, "NOT_FOUND");
    await sql`SET CONSTRAINTS uq_lessons_order DEFERRED`.execute(trx);
    await trx.updateTable("lessons").set({ sequence_order: sql<number>`sequence_order - 1` }).where("course_id", "=", courseId).where("sequence_order", ">", del.sequence_order).execute();
    await recomputeDuration(trx, courseId);
  });
}

export async function reorderLessons(user: CurrentUser, courseId: string, orderedIds: string[]) {
  await loadOwnedCourse(user, courseId);
  await ctx()
    .db.transaction()
    .execute(async (trx) => {
      const existing = await trx.selectFrom("lessons").select("id").where("course_id", "=", courseId).forUpdate().execute();
      const ids = new Set(existing.map((l) => l.id));
      if (orderedIds.length !== ids.size || !orderedIds.every((id) => ids.has(id)) || new Set(orderedIds).size !== orderedIds.length) {
        throw new HttpError(400, "ORDER_MISMATCH");
      }
      // Unique (course_id, sequence_order) is DEFERRABLE: swap freely, checked at commit
      await sql`SET CONSTRAINTS uq_lessons_order DEFERRED`.execute(trx);
      for (const [i, id] of orderedIds.entries()) {
        await trx.updateTable("lessons").set({ sequence_order: i + 1 }).where("id", "=", id).execute();
      }
    });
}

export async function addQuestion(
  user: CurrentUser,
  courseId: string,
  input: { text: string; options: string[]; correctIndex: number; assessmentType: "pre" | "lesson" | "post"; lessonId?: string | undefined; tags?: string[] | undefined },
) {
  await loadOwnedCourse(user, courseId);
  if (input.correctIndex < 0 || input.correctIndex >= input.options.length) throw new HttpError(400, "BAD_CORRECT_INDEX");
  if ((input.assessmentType === "lesson") !== Boolean(input.lessonId)) throw new HttpError(400, "ASSESSMENT_TARGET_INVALID");
  if (input.lessonId) {
    const lesson = await ctx().db.selectFrom("lessons").select("id").where("id", "=", input.lessonId).where("course_id", "=", courseId).executeTakeFirst();
    if (!lesson) throw new HttpError(404, "NOT_FOUND");
  }
  const options = input.options.map((text, i) => ({ id: String.fromCharCode(97 + i), text: text.trim() }));
  return ctx()
    .db.insertInto("quiz_questions")
    .values({
      course_id: courseId,
      assessment_type: input.assessmentType,
      lesson_id: input.lessonId ?? null,
      question_text: input.text.trim(),
      options: JSON.stringify(options),
      correct_option_id: options[input.correctIndex]!.id,
      tags: input.tags ?? [],
    })
    .returning("id")
    .executeTakeFirstOrThrow();
}

/** Soft delete: past attempts keep their snapshot */
export async function removeQuestion(user: CurrentUser, courseId: string, questionId: string) {
  await loadOwnedCourse(user, courseId);
  await ctx().db.updateTable("quiz_questions").set({ is_active: false }).where("id", "=", questionId).where("course_id", "=", courseId).execute();
}

/** Update an existing quiz question. When correct_option_id changes, creates correction records for all submitted attempts. */
export async function updateQuestion(
  user: CurrentUser,
  courseId: string,
  questionId: string,
  input: {
    text: string;
    options: string[];
    correctIndex: number;
    assessmentType: "pre" | "lesson" | "post";
    lessonId?: string | null | undefined;
    tags?: string[] | undefined;
  },
) {
  const { db } = ctx();
  await loadOwnedCourse(user, courseId);
  if (input.correctIndex < 0 || input.correctIndex >= input.options.length) throw new HttpError(400, "BAD_CORRECT_INDEX", "ลำดับคำตอบที่ถูกต้องไม่ถูกต้อง");
  if ((input.assessmentType === "lesson") !== Boolean(input.lessonId)) throw new HttpError(400, "ASSESSMENT_TARGET_INVALID", "แบบทดสอบระหว่างบทต้องระบุบทเรียน");
  if (input.lessonId) {
    const lesson = await db.selectFrom("lessons").select("id").where("id", "=", input.lessonId).where("course_id", "=", courseId).executeTakeFirst();
    if (!lesson) throw new HttpError(404, "NOT_FOUND", "ไม่พบบทเรียนที่ระบุ");
  }
  const options = input.options.map((text, i) => ({ id: String.fromCharCode(97 + i), text: text.trim() }));
  const newCorrectOptionId = options[input.correctIndex]!.id;
  const newCorrectText = options[input.correctIndex]!.text;

  const existing = await db
    .selectFrom("quiz_questions")
    .select(["correct_option_id", "options"])
    .where("id", "=", questionId)
    .where("course_id", "=", courseId)
    .executeTakeFirst();
  if (!existing) throw new HttpError(404, "NOT_FOUND");

  const oldOptions = existing.options as unknown as Array<{ id: string; text: string }>;
  const oldCorrectText = oldOptions.find((o) => o.id === existing.correct_option_id)?.text ?? "";

  await db
    .updateTable("quiz_questions")
    .set({
      question_text: input.text.trim(),
      options: JSON.stringify(options),
      correct_option_id: newCorrectOptionId,
      assessment_type: input.assessmentType,
      lesson_id: input.lessonId ?? null,
      tags: input.tags ?? [],
    })
    .where("id", "=", questionId)
    .where("course_id", "=", courseId)
    .execute();

  if (existing.correct_option_id !== newCorrectOptionId && oldCorrectText !== newCorrectText) {
    await _createCorrections(db, courseId, questionId, oldCorrectText, newCorrectText);
  }
}

async function _createCorrections(
  db: ReturnType<typeof ctx>["db"],
  courseId: string,
  questionId: string,
  oldCorrectText: string,
  newCorrectText: string,
) {
  const attempts = await db
    .selectFrom("quiz_attempts as a")
    .innerJoin("enrollments as e", "e.id", "a.enrollment_id")
    .innerJoin("courses as c", "c.id", "e.course_id")
    .select(["a.id", "a.questions_snapshot", "a.user_answers", "a.score_percentage", "a.is_passed", "c.passing_quiz_score"])
    .where("e.course_id", "=", courseId)
    .where("a.submitted_at", "is not", null)
    .execute();

  const rows: Array<{
    course_id: string; question_id: string; attempt_id: string;
    old_correct_text: string; new_correct_text: string;
    old_score_percentage: number; new_score_percentage: number;
    old_is_passed: boolean; new_is_passed: boolean;
  }> = [];

  for (const attempt of attempts) {
    const snapshot = attempt.questions_snapshot as unknown as AttemptSnapshotItem[];
    const answers = (attempt.user_answers ?? {}) as Record<string, string>;
    const override = gradeWithKeyOverride(snapshot, answers, questionId, newCorrectText);
    if (!override) continue;

    const oldScore = Number(attempt.score_percentage ?? 0);
    const newScore = override.scorePercentage;
    const passing = Number(attempt.passing_quiz_score ?? 0);

    rows.push({
      course_id: courseId,
      question_id: questionId,
      attempt_id: attempt.id,
      old_correct_text: oldCorrectText,
      new_correct_text: newCorrectText,
      old_score_percentage: oldScore,
      new_score_percentage: newScore,
      old_is_passed: attempt.is_passed ?? false,
      new_is_passed: newScore >= passing,
    });
  }

  if (rows.length > 0) {
    await db
      .insertInto("quiz_score_corrections")
      .values(rows)
      .onConflict((oc) => oc.columns(["question_id", "attempt_id"]).doUpdateSet((eb) => ({
        old_correct_text: eb.ref("excluded.old_correct_text"),
        new_correct_text: eb.ref("excluded.new_correct_text"),
        old_score_percentage: eb.ref("excluded.old_score_percentage"),
        new_score_percentage: eb.ref("excluded.new_score_percentage"),
        old_is_passed: eb.ref("excluded.old_is_passed"),
        new_is_passed: eb.ref("excluded.new_is_passed"),
        applied_at: null,
        applied_by: null,
      })))
      .execute();
  }
}

/** Preview pending correction records for a course (unapplied ones). */
export async function listPendingCorrections(user: CurrentUser, courseId: string) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  const rows = await db
    .selectFrom("quiz_score_corrections as c")
    .innerJoin("quiz_questions as q", "q.id", "c.question_id")
    .select([
      "c.id", "c.attempt_id", "c.question_id", "q.question_text",
      "c.old_correct_text", "c.new_correct_text",
      "c.old_score_percentage", "c.new_score_percentage",
      "c.old_is_passed", "c.new_is_passed", "c.created_at",
    ])
    .where("c.course_id", "=", courseId)
    .where("c.applied_at", "is", null)
    .orderBy("c.created_at", "asc")
    .execute();

  const changed = rows.filter((r) => r.old_is_passed !== r.new_is_passed);
  return { corrections: rows, passChanges: changed.length };
}

/** Apply all pending corrections for a course. */
export async function applyCorrections(user: CurrentUser, courseId: string, ip: string) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  const pending = await db
    .selectFrom("quiz_score_corrections")
    .select(["id", "attempt_id", "new_score_percentage", "new_is_passed"])
    .where("course_id", "=", courseId)
    .where("applied_at", "is", null)
    .execute();

  if (pending.length === 0) return { applied: 0 };

  await db.transaction().execute(async (trx) => {
    for (const c of pending) {
      await trx
        .updateTable("quiz_attempts")
        .set({ score_percentage: c.new_score_percentage, is_passed: c.new_is_passed })
        .where("id", "=", c.attempt_id)
        .execute();
    }
    const now = new Date();
    await trx
      .updateTable("quiz_score_corrections")
      .set({ applied_at: now, applied_by: user!.id })
      .where("course_id", "=", courseId)
      .where("applied_at", "is", null)
      .execute();
  });

  await audit(db, { action: "quiz.corrections_applied", userId: user!.id, entityType: "course", entityId: courseId, ip, details: { count: pending.length } });
  return { applied: pending.length };
}

/** Update quiz draw count for a course (null = use all questions). */
export async function updateQuizDrawCount(user: CurrentUser, courseId: string, drawCount: number | null) {
  await loadOwnedCourse(user, courseId);
  await ctx().db
    .updateTable("courses")
    .set({ quiz_draw_count: drawCount })
    .where("id", "=", courseId)
    .execute();
}

/**
 * List all learners enrolled in a course with their progress, quiz attempts and completion status.
 */
export async function listCourseLearners(
  user: CurrentUser,
  courseId: string,
  params: { query?: string | undefined; status?: string | undefined; page?: number | undefined; pageSize?: number | undefined } = {},
) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  const q = (params.query ?? "").trim();
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(10, params.pageSize || 50));

  let query = db
    .selectFrom("enrollments as e")
    .innerJoin("users as u", "u.id", "e.user_id")
    .leftJoin("certificates as cert", "cert.enrollment_id", "e.id")
    .select([
      "e.id as enrollment_id",
      "e.status",
      "e.enrolled_at",
      "e.completed_at",
      "u.id as user_id",
      "u.email as user_email",
      "u.legal_full_name_th",
      "u.legal_full_name_en",
      "cert.certificate_code",
      sql<number>`(select coalesce(sum(p.accumulated_valid_sec), 0)::int from lesson_progress p where p.enrollment_id = e.id)`.as("study_sec"),
      sql<number>`(select count(*)::int from lesson_progress p join lessons l on l.id = p.lesson_id where p.enrollment_id = e.id and l.course_id = ${courseId} and p.is_completed)`.as("lessons_completed"),
      sql<number>`(select count(*)::int from lessons l where l.course_id = ${courseId})`.as("lessons_total"),
      sql<string | null>`(select max(a.score_percentage)::text from quiz_attempts a where a.enrollment_id = e.id and a.assessment_type = 'post' and a.is_passed)`.as("best_quiz_score"),
      sql<number>`(select count(*)::int from quiz_attempts a where a.enrollment_id = e.id and a.assessment_type = 'post' and a.started_at > now() - interval '24 hours')`.as("attempts_24h"),
      sql<number>`(select count(*)::int from quiz_attempts a where a.enrollment_id = e.id and a.assessment_type = 'post')`.as("total_attempts"),
    ])
    .where("e.course_id", "=", courseId);

  if (q) {
    query = query.where((eb) =>
      eb.or([
        eb("u.email", "ilike", `%${q}%`),
        eb("u.legal_full_name_th", "ilike", `%${q}%`),
        eb("u.legal_full_name_en", "ilike", `%${q}%`),
      ]),
    );
  }

  if (params.status) {
    query = query.where("e.status", "=", params.status);
  }

  const learners = await query
    .orderBy("e.enrolled_at", "desc")
    .limit(pageSize)
    .offset((page - 1) * pageSize)
    .execute();

  const total = await db
    .selectFrom("enrollments as e")
    .innerJoin("users as u", "u.id", "e.user_id")
    .select(sql<number>`count(*)::int`.as("count"))
    .where("e.course_id", "=", courseId)
    .$if(Boolean(q), (eb) =>
      eb.where((b) =>
        b.or([
          b("u.email", "ilike", `%${q}%`),
          b("u.legal_full_name_th", "ilike", `%${q}%`),
          b("u.legal_full_name_en", "ilike", `%${q}%`),
        ]),
      ),
    )
    .$if(Boolean(params.status), (eb) => eb.where("e.status", "=", params.status!))
    .executeTakeFirstOrThrow();

  return {
    learners: learners.map((l) => ({
      ...l,
      enrolled_at: new Date(l.enrolled_at).toISOString(),
      completed_at: l.completed_at ? new Date(l.completed_at).toISOString() : null,
    })),
    total: total.count,
    page,
    pageSize,
  };
}

/**
 * Reset quiz attempts lockout for a student in this course (e.g. after network drop / crash).
 */
export async function resetCourseLearnerQuizAttempts(
  user: CurrentUser,
  courseId: string,
  enrollmentId: string,
  meta: { ip: string },
  options?: { assessmentType?: "pre" | "lesson" | "post"; lessonId?: string; reason?: string },
) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  const enrollment = await db
    .selectFrom("enrollments")
    .select(["id", "user_id"])
    .where("id", "=", enrollmentId)
    .where("course_id", "=", courseId)
    .executeTakeFirst();
  if (!enrollment) throw new HttpError(404, "NOT_FOUND", "ไม่พบการลงทะเบียนนี้ในหลักสูตร");

  const assessmentType = options?.assessmentType ?? "post";
  const lessonId = options?.lessonId ?? null;

  await db.transaction().execute(async (trx) => {
    // Close any stuck-open attempt so uq_quiz_attempt_open is cleared (safe regardless of type)
    let closeQuery = trx
      .updateTable("quiz_attempts")
      .set({ submitted_at: new Date(), user_answers: "{}", score_percentage: "0", is_passed: false })
      .where("enrollment_id", "=", enrollmentId)
      .where("submitted_at", "is", null)
      .where("assessment_type", "=", assessmentType);
    if (lessonId) closeQuery = closeQuery.where("lesson_id", "=", lessonId);
    await closeQuery.execute();

    // A03: insert a lockout-reset record so the next startAssessment call uses this timestamp
    // as the window start instead of now()-24h, without touching historical attempt timestamps.
    await trx
      .insertInto("quiz_lockout_resets")
      .values({
        enrollment_id: enrollmentId,
        assessment_type: assessmentType,
        lesson_id: lessonId ?? undefined,
        granted_by: user.id,
        reason: options?.reason ?? null,
      })
      .execute();
  });

  await audit(db, {
    action: "course.quiz_attempts_reset",
    userId: user.id,
    entityType: "course",
    entityId: courseId,
    ip: meta.ip,
    details: { enrollmentId, targetUserId: enrollment.user_id, assessmentType, lessonId },
  });

  return { ok: true };
}

/**
 * Detailed lesson progress and quiz attempt history for a specific student in this course.
 */
export async function getCourseLearnerProgressDetail(
  user: CurrentUser,
  courseId: string,
  enrollmentId: string,
) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();

  const enrollment = await db
    .selectFrom("enrollments as e")
    .innerJoin("users as u", "u.id", "e.user_id")
    .select([
      "e.id",
      "e.status",
      "e.enrolled_at",
      "e.completed_at",
      "u.email",
      "u.legal_full_name_th",
      "u.legal_full_name_en",
    ])
    .where("e.id", "=", enrollmentId)
    .where("e.course_id", "=", courseId)
    .executeTakeFirst();
  if (!enrollment) throw new HttpError(404, "NOT_FOUND");

  const lessons = await db
    .selectFrom("lessons as l")
    .leftJoin("lesson_progress as p", (j) =>
      j.onRef("p.lesson_id", "=", "l.id").on("p.enrollment_id", "=", enrollmentId),
    )
    .select([
      "l.id",
      "l.sequence_order",
      "l.title",
      "l.duration_sec",
      "l.checkpoint_question",
      "l.checkpoint_at_sec",
      "p.is_completed",
      "p.accumulated_valid_sec",
      "p.max_watched_sec",
      "p.watched_chunks",
      "p.total_chunks_required",
    ])
    .where("l.course_id", "=", courseId)
    .orderBy("l.sequence_order", "asc")
    .execute();

  const attempts = await db
    .selectFrom("quiz_attempts")
    .select([
      "id",
      "assessment_type",
      "started_at",
      "submitted_at",
      "score_percentage",
      "is_passed",
    ])
    .where("enrollment_id", "=", enrollmentId)
    .orderBy("started_at", "desc")
    .limit(20)
    .execute();

  return {
    enrollment: {
      ...enrollment,
      enrolled_at: new Date(enrollment.enrolled_at).toISOString(),
      completed_at: enrollment.completed_at ? new Date(enrollment.completed_at).toISOString() : null,
    },
    lessons,
    attempts: attempts.map((a) => ({
      ...a,
      started_at: new Date(a.started_at).toISOString(),
      submitted_at: a.submitted_at ? new Date(a.submitted_at).toISOString() : null,
    })),
  };
}

/** Spec 5.3 #2 anti-farming rules are checked here, before a course can be published */
export async function setVisibility(user: CurrentUser, courseId: string, visibility: "draft" | "published" | "unlisted" | "archived" | "enrollment_closed", meta: { ip: string }) {
  const c = await loadOwnedCourse(user, courseId);
  if (c.visibility === "suspended" && user.role !== "admin") throw new HttpError(403, "COURSE_SUSPENDED", "หลักสูตรถูกระงับโดยผู้ดูแลระบบ");
  const { db, env } = ctx();

  if (visibility === "published" || visibility === "unlisted") {
    const stats = await db
      .selectFrom("courses as c")
      .select([
        "c.total_duration_sec",
        sql<number>`(select count(*)::int from lessons l where l.course_id = c.id)`.as("lessons"),
        sql<number>`(select count(*)::int from lessons l where l.course_id = c.id and l.video_status <> 'active')`.as("broken"),
        "c.completion_rule",
        sql<number>`(select count(*)::int from quiz_questions q where q.course_id = c.id and q.assessment_type = 'post' and q.is_active)`.as("questions"),
        sql<number>`(select count(*)::int from quiz_questions q where q.course_id = c.id and q.assessment_type = 'lesson' and q.is_active)`.as("lesson_questions"),
      ])
      .where("c.id", "=", courseId)
      .executeTakeFirstOrThrow();
    const problems: string[] = [];
    if (stats.lessons === 0) problems.push("ต้องมีบทเรียนอย่างน้อย 1 บท");
    if (stats.total_duration_sec < PUBLISH_RULES.minTotalDurationSec) problems.push("ความยาวรวมต้องอย่างน้อย 10 นาที");
    if (stats.completion_rule === "lesson_tests_average") {
      if (stats.lesson_questions < PUBLISH_RULES.minQuestions) problems.push("ต้องมีข้อสอบท้ายคลิปรวมอย่างน้อย 3 ข้อ");
    } else if (stats.questions < PUBLISH_RULES.minQuestions) problems.push("ต้องมีข้อสอบอย่างน้อย 3 ข้อ");
    if (stats.broken > 0) problems.push("มีวิดีโอที่ใช้งานไม่ได้");
    if (problems.length) throw new HttpError(422, "PUBLISH_REQUIREMENTS_NOT_MET", problems.join(" · "));
  }

  const changedAt = new Date();
  const statusLabels = { draft: "ฉบับร่าง", published: "เผยแพร่", unlisted: "ไม่แสดงในคลังหลักสูตร", archived: "ปิดหลักสูตร / เข้าคลัง", enrollment_closed: "ปิดรับสมัครใหม่" } as const;
  await db.transaction().execute(async (trx) => {
    await trx
      .updateTable("courses")
      .set({ visibility, ...(visibility === "published" ? { published_at: sql<Date>`coalesce(published_at, now())` } : {}) })
      .where("id", "=", courseId)
      .execute();
    await addEmailToOutbox(
      trx,
      { template: "course-status-changed", to: user.email, courseTitle: c.title, statusLabel: statusLabels[visibility], manageLink: `${env.APP_ORIGIN}/instructor/courses/${courseId}` },
      { userId: user.id, deduplicationKey: `course-status:${courseId}:${visibility}:${changedAt.toISOString()}` },
    );
  });
  if (visibility === "published") await audit(db, { action: "course.published", userId: user.id, entityType: "course", entityId: courseId, ip: meta.ip });
  if (visibility === "archived") await audit(db, { action: "course.archived", userId: user.id, entityType: "course", entityId: courseId, ip: meta.ip });
}


// ---------------------------------------------------------------------------
// I-03: Pre-publish readiness check — structured result with broken-item IDs
// so the UI can render links instead of a plain error string.
// ---------------------------------------------------------------------------

export async function getPublishReadiness(user: CurrentUser, courseId: string) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  const stats = await db
    .selectFrom("courses as c")
    .select([
      "c.total_duration_sec",
      "c.completion_rule",
      sql<number>`(select count(*)::int from lessons l where l.course_id = c.id)`.as("lessons"),
      sql<number>`(select count(*)::int from quiz_questions q where q.course_id = c.id and q.assessment_type = 'post' and q.is_active)`.as("questions"),
      sql<number>`(select count(*)::int from quiz_questions q where q.course_id = c.id and q.assessment_type = 'lesson' and q.is_active)`.as("lesson_questions"),
    ])
    .where("c.id", "=", courseId)
    .executeTakeFirstOrThrow();
  const brokenLessons = await db
    .selectFrom("lessons")
    .select(["id", "title", "sequence_order"])
    .where("course_id", "=", courseId)
    .where("video_status", "<>", "active")
    .orderBy("sequence_order")
    .execute();

  type Check = { id: string; label: string; ok: boolean; detail?: string };
  const checks: Check[] = [
    { id: "has_lessons", label: "มีบทเรียนอย่างน้อย 1 บท", ok: stats.lessons > 0 },
    { id: "min_duration", label: "ความยาวรวมอย่างน้อย 10 นาที", ok: stats.total_duration_sec >= PUBLISH_RULES.minTotalDurationSec },
    {
      id: "has_questions",
      label: stats.completion_rule === "lesson_tests_average" ? "มีข้อสอบท้ายคลิปรวมอย่างน้อย 3 ข้อ" : "มีข้อสอบอย่างน้อย 3 ข้อ",
      ok: stats.completion_rule === "lesson_tests_average" ? stats.lesson_questions >= PUBLISH_RULES.minQuestions : stats.questions >= PUBLISH_RULES.minQuestions,
    },
    {
      id: "no_broken_lessons",
      label: "ไม่มีวิดีโอที่ใช้งานไม่ได้",
      ok: brokenLessons.length === 0,
      detail: brokenLessons.length > 0 ? `บทที่มีปัญหา: ${brokenLessons.map((l) => `"${l.title}"`).join(", ")}` : undefined,
    },
  ];
  return { ready: checks.every((c) => c.ok), checks, brokenLessonIds: brokenLessons.map((l) => l.id) };
}

// ---------------------------------------------------------------------------
// Learning units (หน่วยการเรียนรู้): a title + summary article grouping lessons.
// Lessons keep their own global order; a unit is a label on a run of lessons.
// ---------------------------------------------------------------------------

export async function addUnit(user: CurrentUser, courseId: string, input: { title: string; summary?: string | null | undefined }) {
  await loadOwnedCourse(user, courseId);
  return ctx()
    .db.transaction()
    .execute(async (trx) => {
      await trx.selectFrom("courses").select("id").where("id", "=", courseId).forUpdate().execute();
      const next = await trx
        .selectFrom("course_units")
        .select(sql<number>`coalesce(max(sequence_order), 0)::int + 1`.as("n"))
        .where("course_id", "=", courseId)
        .executeTakeFirstOrThrow();
      return trx
        .insertInto("course_units")
        .values({ course_id: courseId, sequence_order: next.n, title: input.title.trim(), summary: input.summary?.trim() || null })
        .returning(["id", "sequence_order", "title", "summary"])
        .executeTakeFirstOrThrow();
    });
}

export async function updateUnit(user: CurrentUser, courseId: string, unitId: string, patch: { title?: string | undefined; summary?: string | null | undefined }) {
  await loadOwnedCourse(user, courseId);
  const set: { title?: string; summary?: string | null; updated_at: Date } = { updated_at: new Date() };
  if (patch.title !== undefined) set.title = patch.title.trim();
  if (patch.summary !== undefined) set.summary = patch.summary?.trim() || null;
  const res = await ctx().db.updateTable("course_units").set(set).where("id", "=", unitId).where("course_id", "=", courseId).executeTakeFirst();
  if (Number(res.numUpdatedRows) === 0) throw new HttpError(404, "NOT_FOUND");
}

/** Deleting a unit keeps its lessons (they become "not in a unit"). */
export async function deleteUnit(user: CurrentUser, courseId: string, unitId: string) {
  await loadOwnedCourse(user, courseId);
  await ctx()
    .db.transaction()
    .execute(async (trx) => {
      const del = await trx.deleteFrom("course_units").where("id", "=", unitId).where("course_id", "=", courseId).returning("sequence_order").executeTakeFirst();
      if (!del) throw new HttpError(404, "NOT_FOUND");
      await sql`SET CONSTRAINTS uq_course_units_order DEFERRED`.execute(trx);
      await trx
        .updateTable("course_units")
        .set({ sequence_order: sql<number>`sequence_order - 1` })
        .where("course_id", "=", courseId)
        .where("sequence_order", ">", del.sequence_order)
        .execute();
    });
}

export async function reorderUnits(user: CurrentUser, courseId: string, orderedIds: string[]) {
  await loadOwnedCourse(user, courseId);
  await ctx()
    .db.transaction()
    .execute(async (trx) => {
      const existing = await trx.selectFrom("course_units").select("id").where("course_id", "=", courseId).forUpdate().execute();
      const ids = new Set(existing.map((u) => u.id));
      if (orderedIds.length !== ids.size || !orderedIds.every((id) => ids.has(id)) || new Set(orderedIds).size !== orderedIds.length) {
        throw new HttpError(400, "ORDER_MISMATCH");
      }
      await sql`SET CONSTRAINTS uq_course_units_order DEFERRED`.execute(trx);
      for (const [i, id] of orderedIds.entries()) {
        await trx.updateTable("course_units").set({ sequence_order: i + 1 }).where("id", "=", id).execute();
      }
    });
}

/** Unit membership, source credit/description and the learner caution note of one lesson. */
export async function updateLessonDetails(
  user: CurrentUser,
  courseId: string,
  lessonId: string,
  patch: { unitId?: string | null | undefined; description?: string | null | undefined; learnerNote?: string | null | undefined },
) {
  await loadOwnedCourse(user, courseId);
  const { db } = ctx();
  if (patch.unitId) {
    const unit = await db.selectFrom("course_units").select("id").where("id", "=", patch.unitId).where("course_id", "=", courseId).executeTakeFirst();
    if (!unit) throw new HttpError(400, "UNIT_NOT_IN_COURSE", "ไม่พบหน่วยการเรียนรู้นี้ในหลักสูตร");
  }
  const set: { unit_id?: string | null; description?: string | null; learner_note?: string | null } = {};
  if (patch.unitId !== undefined) set.unit_id = patch.unitId;
  if (patch.description !== undefined) set.description = patch.description?.trim() || null;
  if (patch.learnerNote !== undefined) set.learner_note = patch.learnerNote?.trim() || null;
  if (Object.keys(set).length === 0) return;
  const res = await db.updateTable("lessons").set(set).where("id", "=", lessonId).where("course_id", "=", courseId).executeTakeFirst();
  if (Number(res.numUpdatedRows) === 0) throw new HttpError(404, "NOT_FOUND");
}
