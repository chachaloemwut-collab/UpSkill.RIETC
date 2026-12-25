import { z } from "zod";
import { route } from "@/server/http";
import { adminFindByNationalId } from "@/server/admin/users.service";

const Body = z.strictObject({ nationalId: z.string().min(13).max(20) });

export const POST = route<typeof Body>({ auth: "required", roles: ["admin"], body: Body }, async ({ user, body, ip }) => adminFindByNationalId(user!.id, body.nationalId, { ip }));
