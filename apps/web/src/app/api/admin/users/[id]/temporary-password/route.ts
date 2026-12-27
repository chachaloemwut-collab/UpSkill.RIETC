import { z } from "zod";
import { route } from "@/server/http";
import { PROOF_METHODS, adminSetTemporaryPassword } from "@/server/admin/password.service";
import { uuidParam } from "@/server/params";

const Body = z.strictObject({
  // Empty = let the server generate one
  password: z.string().max(256).optional(),
  verifyEmail: z.boolean().default(false),
  // Required when the account has no verified email: how the admin checked the owner's identity
  proof: z.enum(PROOF_METHODS).optional(),
});

export const POST = route<typeof Body, { id: string }>({ auth: "required", roles: ["admin"], body: Body }, async ({ params, user, ip, body }) => ({
  ok: true,
  ...(await adminSetTemporaryPassword(user!.id, uuidParam(params.id), { password: body.password, verifyEmail: body.verifyEmail, proof: body.proof }, { ip })),
}));
