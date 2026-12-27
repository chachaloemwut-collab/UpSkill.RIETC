import { expect, it } from "vitest";
import { learningAction, type LearningStep } from "./completion.ts";

const course = { slug: "a", completion_rule: "post_test", passing_quiz_score: 80, is_sequential_locked: true, credential_enabled: true, credential_name_th: "วุฒิบัตร" };
const clip: LearningStep = { id: "x", order: 1, completed: false, broken: false, watchedPercent: 0, checkpointPassed: true, lessonTestQuestionCount: 0, lessonTestBestScore: null, lessonTestPassed: true };
const test = { ...clip, completed: true, lessonTestQuestionCount: 1, lessonTestPassed: false };
const solve = (steps: LearningStep[], state = "in_progress", pre = true, post = true) => learningAction(course, state, steps, pre, post, false);
it("respects access, pre-test and sequential locks", () => {
  expect(solve([clip], "revoked", false).reason).toBe("revoked");
  expect(solve([clip], "in_progress", false).reason).toBe("pre");
  expect(solve([{ ...clip, broken: true }, clip]).reason).toBe("blocked");
  expect(solve([{ ...clip, watchedPercent: 70, checkpointPassed: false }]).reason).toBe("checkpoint");
});
it("does not infer post-test eligibility from missing next video", () => {
  expect(solve([]).reason).toBe("blocked");
  expect(solve([test, clip])).toMatchObject({ href: "/courses/a/lessons/x/test", percent: 0 });
  const done = [{ ...clip, completed: true }];
  expect(solve(done).reason).toBe("post");
  expect(solve(done, "in_progress", true, false).reason).toBe("review");
});
it("routes low averages back to a lesson test", () => {
  expect(learningAction({ ...course, completion_rule: "lesson_tests_average" }, "in_progress",
    [{ ...test, lessonTestBestScore: 0 }], true, true, false).reason).toBe("retry");
});
it("flags 0/10 without revoking the historical award", () => {
  expect(solve(Array(10).fill(clip), "completed")).toMatchObject({ review: true, percent: 0, href: "/courses/a/certificate" });
});
it("keeps archived learning open and holds scheduled or suspended enrollment", () => {
  expect(learningAction({ ...course, visibility: "archived" }, "in_progress", [clip], true, true, false).reason).toBe("lesson");
  expect(solve([clip], "scheduled", false).reason).toBe("scheduled");
  expect(learningAction({ ...course, visibility: "suspended" }, "in_progress", [clip], true, true, false).reason).toBe("unavailable");
});
