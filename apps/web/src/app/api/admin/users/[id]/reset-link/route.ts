import { z } from "zod";
import { route } from "@/server/http";
import { PROOF_METHODS, adminCreateResetLink } from "@/server/admin/password.service";
import { uuidParam } from "@/server/params";

// proof: required when the account has no verified email (how the admin checked the owner's identity)
const Body = z.strictObject({ proof: z.enum(PROOF_METHODS).optional() });

export const POST = route<typeof Body, { id: string }>({ auth: "required", roles: ["admin"], body: Body }, async ({ params, user, ip, body }) => ({
  ok: true,
  ...(await adminCreateResetLink(user!.id, uuidParam(params.id), { ip }, body.proof)),
}));
