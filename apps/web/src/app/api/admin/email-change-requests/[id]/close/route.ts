import { route } from "@/server/http";
import { closeEmailChangeRequest } from "@/server/admin/password.service";
import { uuidParam } from "@/server/params";

// AU15: the requester withdraws, or another admin turns the request down; the account is not touched
export const POST = route<never, { id: string }>({ auth: "required", roles: ["admin"] }, async ({ params, user, ip }) => {
  await closeEmailChangeRequest(user!.id, uuidParam(params.id), { ip });
  return { ok: true };
});
