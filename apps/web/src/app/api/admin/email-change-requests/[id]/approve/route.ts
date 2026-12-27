import { route } from "@/server/http";
import { approveEmailChangeRequest } from "@/server/admin/password.service";
import { uuidParam } from "@/server/params";

// AU15: a second admin approves; the account changes and the single link goes to the new address only now
export const POST = route<never, { id: string }>({ auth: "required", roles: ["admin"] }, async ({ params, user, ip }) => ({
  ok: true,
  ...(await approveEmailChangeRequest(user!.id, uuidParam(params.id), { ip })),
}));
