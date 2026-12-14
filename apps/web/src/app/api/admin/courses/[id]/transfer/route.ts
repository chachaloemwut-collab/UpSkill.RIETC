import { z } from "zod";
import { route, HttpError } from "@/server/http";
import { ctx } from "@/server/context";
import { audit } from "@/server/audit";
import { uuidParam } from "@/server/params";

const Body = z.strictObject({ text: z.string().trim().max(60).regex(/^[^<>\r\n]*$/), confirmed: z.literal(true) });

export const PUT = route<typeof Body, { id: string }>({ auth: "required", roles: ["admin"], body: Body }, async ({ user, params, body, ip }) => {
  if (!user?.isSystemOwner) throw new HttpError(403, "FORBIDDEN");
  const id = uuidParam(params.id);
  const key = `transfer_course:${id}`;
  await ctx().db.transaction().execute(async trx => {
    const course = await trx.selectFrom("courses").select("id").where("id", "=", id).executeTakeFirst();
    if (!course) throw new HttpError(404, "NOT_FOUND");
    const value = { text: body.text };
    await trx.insertInto("system_settings").values({ key, value, updated_by: user.id })
      .onConflict(oc => oc.column("key").doUpdateSet({ value, updated_at: new Date(), updated_by: user.id })).execute();
    await audit(trx, { action: "course.transfer_approval", entityType: "course", entityId: id, userId: user.id, ip, details: value });
  });
  return { ok: true };
});
