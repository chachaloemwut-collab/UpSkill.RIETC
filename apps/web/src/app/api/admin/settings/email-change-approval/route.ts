import { z } from "zod";
import { route } from "@/server/http";
import { getEmailChangeApproval, updateEmailChangeApproval } from "@/server/admin/password.service";

// AU15: whether an admin's email change needs a second admin's approval (off by default; only the owner may switch it)
export const GET = route({ auth: "required", roles: ["admin"] }, async () => getEmailChangeApproval());

const Body = z.strictObject({ requireSecondAdmin: z.boolean() });
export const PATCH = route<typeof Body>({ auth: "required", roles: ["admin"], body: Body }, async ({ user, body, ip }) =>
  updateEmailChangeApproval(user!, body.requireSecondAdmin, { ip }),
);
