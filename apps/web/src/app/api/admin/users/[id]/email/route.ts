import { z } from "zod";
import { route } from "@/server/http";
import { PROOF_METHODS, adminChangeEmail } from "@/server/admin/password.service";
import { uuidParam } from "@/server/params";

// Change the email of a member who cannot open the old mailbox, after checking their identity outside the system
const Body = z.strictObject({ email: z.string().min(3).max(254), proof: z.enum(PROOF_METHODS) });

export const POST = route<typeof Body, { id: string }>({ auth: "required", roles: ["admin"], body: Body }, async ({ params, user, ip, body }) => ({
  ok: true,
  ...(await adminChangeEmail(user!.id, uuidParam(params.id), { email: body.email, proof: body.proof }, { ip })),
}));
