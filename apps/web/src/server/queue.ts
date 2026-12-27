import "server-only";
import { Queue } from "bullmq";
import { ctx } from "./context";

// Heavy or slow work (PDF rendering, YouTube API, SMTP) runs in apps/worker, not in the web request path
const queues = new Map<string, Queue>();
function queue(name: "certificate-pdf" | "certificate-artwork" | "video-recheck"): Queue {
  let q = queues.get(name);
  if (!q) {
    q = new Queue(name, { connection: ctx().redis });
    queues.set(name, q);
  }
  return q;
}

export async function enqueueCertificatePdf(code: string) {
  await queue("certificate-pdf").add(
    "render",
    { code },
    { jobId: `pdf-${code}`, attempts: 5, backoff: { type: "exponential", delay: 5_000 }, removeOnComplete: true },
  );
}

export async function enqueueArtworkRevision(code: string, revision: string) {
  await queue("certificate-artwork").add("rerender", { code }, {
    jobId: `art-${revision}-${code}`, attempts: 3, backoff: { type: "exponential", delay: 5_000 },
    removeOnComplete: true, removeOnFail: true,
  });
}

export async function enqueueVideoRecheck(lessonId: string) {
  // jobId dedupes: many reports for the same lesson within the delay become one job
  await queue("video-recheck").add("report", { lessonId }, { jobId: `vr-${lessonId}`, removeOnComplete: true, delay: 30_000 });
}


/** Keep the original job id so concurrent requests cannot schedule duplicate renders. */
export async function retryCertificatePdf(code: string) {
  const q = queue("certificate-pdf");
  const jobId = `pdf-${code}`;
  const job = await q.getJob(jobId);
  if (job) {
    if (!(await job.isFailed())) return false;
    await job.updateData({ ...job.data, notify: false });
    await job.retry("failed", { resetAttemptsMade: true });
  } else {
    await q.add("render", { code, notify: false }, { jobId, attempts: 5, backoff: { type: "exponential", delay: 5000 }, removeOnComplete: true });
  }
  return true;
}
