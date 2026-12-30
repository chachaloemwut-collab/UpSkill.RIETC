import { z } from "zod";
import { MAX_COURSE_SIGNERS } from "@upskill/core/certificate-patterns";
import { route } from "@/server/http";
import { uuidParam } from "@/server/params";
import { saveCourseSigners } from "@/server/certificates/signature.service";

const Body = z.strictObject({
  signers: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/).optional(),
        name: z.string().trim().max(255),
        title: z.string().trim().max(255).nullable().optional(),
      }),
    )
    .max(MAX_COURSE_SIGNERS),
});

/** Admin-only: manage the per-course list of 1–3 certificate signers (names, titles, ordering). */
export const PUT = route<typeof Body, { id: string }>({ auth: "required", roles: ["admin"], body: Body }, async ({ params, body, user, ip }) =>
  saveCourseSigners(user!, uuidParam(params.id), body.signers, { ip }),
);
