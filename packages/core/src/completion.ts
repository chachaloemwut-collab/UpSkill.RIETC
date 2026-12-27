/**
 * Course completion rules (pure; client-safe — no node:* imports).
 *
 * post_test            = pass the end-of-course post-test (original rule)
 * lesson_tests_average = no post-test: every end-of-lesson test must be answered at least once, and the
 *                        combined score (each lesson's best attempt, weighted by its number of questions)
 *                        must reach the course's passing score. Learners may retake a lesson test to
 *                        raise its best score (subject to the daily attempt limit).
 */
export type CompletionRule = "post_test" | "lesson_tests_average";

export interface LessonTestResult {
  /** Active questions in this lesson's test (0 = the lesson has no test). */
  questionCount: number;
  /** Best submitted score 0..100, or null when never submitted. */
  bestScore: number | null;
}

export interface LessonTestsSummary {
  /** Lessons that have a test. */
  tests: number;
  /** Lessons whose test has been submitted at least once. */
  answered: number;
  /** Combined score 0..100 over the answered tests (questions-weighted), null when nothing answered. */
  scorePercent: number | null;
  /** Correct answers / total questions over ALL tests (unanswered count as 0 correct). */
  correct: number;
  totalQuestions: number;
  /** Every test answered and the combined score reaches the passing score. */
  passed: boolean;
}

export function summarizeLessonTests(results: readonly LessonTestResult[], passingScore: number): LessonTestsSummary {
  const withTest = results.filter((r) => r.questionCount > 0);
  const answeredTests = withTest.filter((r) => r.bestScore !== null);
  const totalQuestions = withTest.reduce((n, r) => n + r.questionCount, 0);
  const answeredQuestions = answeredTests.reduce((n, r) => n + r.questionCount, 0);
  // Round to whole questions: a best score is always k/n of that test's questions
  const correct = answeredTests.reduce((n, r) => n + Math.round(((r.bestScore ?? 0) / 100) * r.questionCount), 0);
  const scorePercent = answeredQuestions > 0 ? round2((correct / answeredQuestions) * 100) : null;
  const allAnswered = withTest.length > 0 && answeredTests.length === withTest.length;
  const overall = totalQuestions > 0 ? (correct / totalQuestions) * 100 : 0;
  return {
    tests: withTest.length,
    answered: answeredTests.length,
    scorePercent,
    correct,
    totalQuestions,
    passed: allAnswered && overall + 1e-9 >= passingScore,
  };
}

/** Whether a lesson's own test is "done" enough to move on, per the course rule. */
export function lessonTestSatisfied(rule: CompletionRule, test: { required: boolean; passed: boolean; submitted: boolean }): boolean {
  if (!test.required) return true;
  return rule === "lesson_tests_average" ? test.submitted : test.passed;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface LearningStep {
  id: string;
  order: number;
  completed: boolean;
  broken: boolean;
  watchedPercent: number;
  checkpointPassed: boolean;
  lessonTestQuestionCount: number;
  lessonTestBestScore: number | null;
  lessonTestPassed: boolean;
}

/** A recommendation only. Never change the recorded result or grant access here. */
export function learningAction(course: {
  slug: string; visibility?: string; completion_rule: string; passing_quiz_score: number; is_sequential_locked: boolean;
  credential_enabled: boolean; credential_name_th: string;
}, status: string, lessons: readonly LearningStep[], preDone: boolean, postConfigured: boolean, issued: boolean) {
  const base = `/courses/${course.slug}`;
  const action = (reason: string, label: string, path = "") => ({ reason, label, href: base + path });
  const average = course.completion_rule === "lesson_tests_average";
  const done = (l: LearningStep) => lessonTestSatisfied(average ? "lesson_tests_average" : "post_test", {
    required: l.lessonTestQuestionCount > 0, passed: l.lessonTestPassed, submitted: l.lessonTestBestScore !== null,
  });
  const finished = lessons.filter(l => l.completed && done(l)).length;
  const review = status === "completed" && (!lessons.length || finished !== lessons.length);
  function choose() {
    if (status === "revoked") return action("revoked", "ถูกเพิกถอน");
    if (course.visibility === "suspended" || course.visibility === "draft") return {
      reason: "unavailable", label: "หลักสูตรยังไม่เปิดให้เรียน", href: "/my-courses",
    };
    if (status === "scheduled") return action("scheduled", "รอวันเปิดอบรม");
    if (status === "completed") return course.credential_enabled
      ? action("certificate", (issued ? "ดู" : "รับ") + course.credential_name_th, "/certificate")
      : action("completed", "ดูผลการเรียน");
    if (status !== "in_progress") return action("waiting", "ดูสถานะการสมัคร");
    if (!preDone) return action("pre", "ทำ Pre-test ก่อนเริ่มเรียน", "/pre-test");
    const first = lessons.findIndex(l => !l.completed || !done(l));
    const open = course.is_sequential_locked && first >= 0 ? lessons.slice(0, first + 1) : lessons;
    const test = open.find(l => l.completed && !done(l));
    if (test) return action("test", `ทำแบบทดสอบท้ายคลิปที่ ${test.order}`, `/lessons/${test.id}/test`);
    const pending = open.find(l => !l.completed && !l.broken && !l.checkpointPassed && l.watchedPercent > 0);
    if (pending) return action("checkpoint", `ตอบคำถามระหว่างคลิปที่ ${pending.order}`, `/lessons/${pending.id}`);
    const next = open.find(l => !l.completed && !l.broken);
    if (next) return action("lesson", `${finished || next.watchedPercent ? "เรียนต่อ" : "เริ่มเรียน"}: คลิปที่ ${next.order}`, `/lessons/${next.id}`);
    if (!lessons.length || finished !== lessons.length) return action("blocked", "ตรวจสอบบทเรียนที่ยังไม่พร้อม");
    if (!average && postConfigured) return action("post", "ทำ Post-test ท้ายหลักสูตร", "/quiz");
    if (average) {
      const summary = summarizeLessonTests(lessons.map(l => ({ questionCount: l.lessonTestQuestionCount, bestScore: l.lessonTestBestScore })), course.passing_quiz_score);
      const retry = lessons.find(l => l.lessonTestQuestionCount && (l.lessonTestBestScore ?? 0) < 100);
      if (!summary.passed && retry) return action("retry", `ทำแบบทดสอบคลิปที่ ${retry.order} ใหม่`, `/lessons/${retry.id}/test`);
    }
    return action("review", "ตรวจสอบผลการเรียนกับผู้สอน");
  }
  return { ...choose(), finished, review, percent: lessons.length ? Math.round(100 * finished / lessons.length) : 0 };
}
