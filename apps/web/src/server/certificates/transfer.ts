import "server-only";
import { ctx } from "../context";

/** Course approval applies to future issues. A separate immutable-by-convention
 * entry marks the signed text of each issued document, never a legacy snapshot. */
export async function transferText(key: string) {
  const row = await ctx().db.selectFrom("system_settings").select("value").where("key", "=", key).executeTakeFirst();
  const value = row?.value;
  return value && typeof value === "object" && !Array.isArray(value) && typeof value.text === "string" ? value.text : "";
}

export async function approvedSnapshot(code: string, signed: string | null) {
  return signed && await transferText(`transfer_issued:${code}`) === signed ? signed : null;
}
